"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { reportId } from "@/features/reports/validation";
import { requireModerationAdmin } from "./server";
import { violationReasons, type ActionResult } from "./model";

function noteValue(formData: FormData, max: number) {
  const raw = formData.get("note");
  return typeof raw === "string" && raw.trim().length <= max ? raw.trim() : null;
}

export async function submitViolation(item: string, _state: ActionResult, form: FormData): Promise<ActionResult> {
  const reason = form.get("reason");
  const note = noteValue(form, 500);
  if (!reportId.safeParse(item).success || typeof reason !== "string" || !Object.hasOwn(violationReasons, reason) || note === null) {
    return { message: "Kiểm tra lại lý do và nội dung báo cáo." };
  }
  const client = await createClient();
  const { data: identity, error: sessionError } = await client.auth.getUser();
  if (sessionError || !identity.user) return { message: "Vui lòng đăng nhập lại để gửi báo cáo." };
  const { data, error } = await client.rpc("campusfind_submit_violation", { p_item: item, p_reason: reason, p_note: note });
  if (error?.message === "Account temporarily restricted") return { message: "Tài khoản đang bị hạn chế. Xem lý do và thời hạn ở trang Tổng quan." };
  if (error) return { message: error.code === "42501" ? "Tin này không còn có thể báo cáo." : "Chưa gửi được báo cáo. Vui lòng thử lại." };
  return { ok: true, message: data ? "Đã gửi báo cáo cho quản trị viên." : "Bạn đã gửi báo cáo cho tin này và đang chờ xử lý." };
}

export async function dismissViolation(item: string, report: string): Promise<ActionResult> {
  if (!reportId.safeParse(item).success || !reportId.safeParse(report).success) return { message: "Báo cáo không hợp lệ." };
  const path = `/admin/items/${item}`;
  const client = await requireModerationAdmin(path);
  const { data, error } = await client.rpc("campusfind_dismiss_violation", { p_report: report, p_item: item });
  if (error) return { message: "Không xử lý được báo cáo. Vui lòng thử lại." };
  revalidatePath("/admin");
  revalidatePath(path);
  return { ok: true, message: data ? "Đã bỏ qua báo cáo." : "Báo cáo này đã được xử lý." };
}

export async function changeVisibility(item: string, hidden: boolean, _state: ActionResult, form: FormData): Promise<ActionResult> {
  const note = noteValue(form, 300);
  if (!reportId.safeParse(item).success || typeof hidden !== "boolean" || !note) return { message: "Nhập lý do từ 1 đến 300 ký tự." };
  const path = `/admin/items/${item}`;
  const client = await requireModerationAdmin(path);
  const { data, error } = await client.rpc("campusfind_moderate_item", { p_item: item, p_hidden: hidden, p_note: note });
  if (error) return { message: "Không đổi được trạng thái tin. Vui lòng thử lại." };
  revalidatePath("/admin");
  revalidatePath(path);
  if (!data) return { message: "Trạng thái tin đã thay đổi. Hãy kiểm tra lại trước khi thao tác." };
  revalidatePath("/items");
  revalidatePath(`/items/${item}`);
  revalidatePath("/my-reports");
  revalidatePath(`/my-reports/${item}`);
  return { ok: true, message: hidden ? "Đã ẩn tin khỏi bảng tin." : "Đã gỡ trạng thái ẩn." };
}

export async function moderateAccount(item: string, kind: "WARN" | "LIMIT" | "LIFT", _state: ActionResult, form: FormData): Promise<ActionResult> {
  const reason = noteValue(form, 300);
  const days = form.get("days");
  if (!reportId.safeParse(item).success || !reason || !["WARN", "LIMIT", "LIFT"].includes(kind) ||
    (kind === "LIMIT" ? days !== "1" && days !== "7" && days !== "30" : days !== null)) {
    return { message: "Kiểm tra lại lý do và thời hạn xử lý." };
  }
  const path = `/admin/accounts/${item}`;
  const client = await requireModerationAdmin(path);
  const { data, error } = await client.rpc("campusfind_moderate_account", {
    p_item: item, p_action: kind, p_days: kind === "LIMIT" ? Number(days) : null, p_reason: reason,
  });
  if (error) return { message: "Không xử lý được tài khoản này." };
  revalidatePath(path);
  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return data ? { ok: true, message: kind === "WARN" ? "Đã gửi cảnh báo." : kind === "LIMIT" ? "Đã hạn chế tài khoản." : "Đã gỡ hạn chế." }
    : { message: "Trạng thái tài khoản đã thay đổi. Hãy kiểm tra lại." };
}
