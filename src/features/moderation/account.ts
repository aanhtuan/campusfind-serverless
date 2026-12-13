import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type AccountModerationNotice = {
  limited_until: string | null;
  limit_reason: string | null;
  warning: { reason: string; created_at: string } | null;
};
export type ModeratedAccount = {
  account_id: string;
  item_id: string;
  display_name: string | null;
  limited_until: string | null;
  updated_at: string;
};
export type AccountReview = {
  id: string;
  display_name: string | null;
  limited_until: string | null;
  item_title: string;
};

export function activeLimit(until: string | null) {
  return until !== null && Date.parse(until) > Date.now();
}

export async function getAccountModerationNotice(client: SupabaseClient) {
  const { data, error } = await client.rpc("campusfind_my_moderation_status");
  if (error) throw new Error("Không tải được trạng thái tài khoản.");
  return data as AccountModerationNotice | null;
}
