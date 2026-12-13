import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth/server";
import { createClient } from "@/lib/supabase/server";

export async function requireModerationAdmin(returnTo = "/admin") {
  const user = await requireUser(returnTo);
  const client = await createClient();
  const { data, error } = await client.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (error) throw new Error("Không kiểm tra được quyền quản trị.");
  if (data?.role !== "ADMIN") notFound();
  return client;
}
