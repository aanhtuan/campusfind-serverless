import type { SupabaseClient } from "@supabase/supabase-js";
import type { ItemReport, ItemPhoto } from "../reports/types";
import { photoFields } from "../reports/types";
import { reportId } from "../reports/validation";
import { discoveryFiltersSchema, escapeLike, type DiscoveryFilters } from "./validation";

export const DISCOVERY_PAGE_SIZE = 12;
const visibleStatuses = ["OPEN", "IN_PROGRESS"];
export const summaryFields = "id,type,title,category,location,event_date,status";
export const detailFields = `${summaryFields},description,created_at`;
export type DiscoverySummary = Pick<ItemReport, "id" | "type" | "title" | "category" | "location" | "event_date" | "status">;
export type DiscoveryItem = DiscoverySummary & Pick<ItemReport, "description" | "created_at">;

export async function listDiscovery(client: SupabaseClient, input: DiscoveryFilters, pageSize = DISCOVERY_PAGE_SIZE) {
  const filters = discoveryFiltersSchema.parse(input);
  let query = client.from("items").select(summaryFields, { count: "exact" }).in("status", visibleStatuses).is("moderation_hidden_at", null);
  // Direct scalar filters are URL-encoded by the SDK. Never interpolate input
  // into a raw PostgREST .or() expression. Wildcards are literal user text.
  if (filters.q) query = query.ilike("title", `%${escapeLike(filters.q)}%`);
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.location) query = query.ilike("location", `%${escapeLike(filters.location)}%`);
  const start = (filters.page - 1) * pageSize;
  const { data, error, count } = await query.order("created_at", { ascending: false })
    .order("id", { ascending: false }).range(start, start + pageSize - 1);
  if (filters.page > 1 && error?.code === "PGRST103") return { items: [], total: 0 };
  if (error || count === null) throw new Error("Items could not be loaded. Please try again.");
  return { items: data as DiscoverySummary[], total: count };
}

export async function countVisibleReports(client: SupabaseClient, group: "LOST" | "FOUND" | "IN_PROGRESS") {
  const visible = client.from("items").select("id", { count: "exact", head: true })
    .in("status", visibleStatuses).is("moderation_hidden_at", null);
  const { count, error } = await (group === "IN_PROGRESS" ? visible.eq("status", group) : visible.eq("type", group));
  return error ? null : count;
}

export async function discoveryItem(client: SupabaseClient, id: string): Promise<DiscoveryItem | null> {
  if (!reportId.safeParse(id).success) return null;
  // Discovery stays public-text-only even for owners. Terminal owner reports
  // belong to protected /my-reports, not this public page after session loss.
  const { data, error } = await client.from("items").select(detailFields).eq("id", id).in("status", visibleStatuses).is("moderation_hidden_at", null).maybeSingle();
  if (error) throw new Error("This item could not be loaded. Please try again.");
  return data as DiscoveryItem | null;
}
export async function visiblePhotos(client: SupabaseClient, id: string): Promise<ItemPhoto[]> {
  reportId.parse(id);
  const { data, error } = await client.from("item_images").select(photoFields).eq("item_id", id).order("image_slot").limit(3);
  if (error) throw new Error("Photos are unavailable for this session.");
  return (data ?? []) as ItemPhoto[];
}

// Called in the browser only after verifying the member session. The public
// report query stays text-only; database and Storage RLS still gate each photo.
export async function visiblePreviewPhotos(client: SupabaseClient, itemIds: string[]): Promise<ItemPhoto[]> {
  const ids = [...new Set(itemIds.map(id => reportId.parse(id)))];
  if (ids.length > DISCOVERY_PAGE_SIZE) throw new Error("Too many preview items.");
  if (!ids.length) return [];
  const { data, error } = await client.from("item_images").select(photoFields)
    .in("item_id", ids).order("item_id").order("image_slot").limit(ids.length * 3);
  if (error) throw new Error("Preview photos are unavailable for this session.");
  const first = new Map<string, ItemPhoto>();
  for (const photo of (data ?? []) as ItemPhoto[]) {
    const previous = first.get(photo.item_id);
    if (ids.includes(photo.item_id) && (!previous || photo.image_slot < previous.image_slot)) first.set(photo.item_id, photo);
  }
  return [...first.values()];
}
