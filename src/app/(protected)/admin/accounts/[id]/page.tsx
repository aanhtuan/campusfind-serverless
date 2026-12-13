import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { accountCode } from "@/features/identity/actors";
import { requireModerationAdmin } from "@/features/moderation/server";
import { activeLimit, type AccountReview } from "@/features/moderation/account";
import { AccountModerationForm } from "@/features/moderation/forms";
import { ReportShell } from "@/features/reports/report-ui";
import { reportId } from "@/features/reports/validation";
import { formatCampusDateTime } from "@/lib/dates";

export const dynamic = "force-dynamic";

const labels = { WARN: "Đã cảnh báo", LIMIT: "Đã hạn chế", LIFT: "Đã gỡ hạn chế" } as const;
type Event = { id: string; item_id: string; action: keyof typeof labels; reason: string; created_at: string; ends_at: string | null };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!reportId.safeParse(id).success) notFound();
  const client = await requireModerationAdmin(`/admin/accounts/${id}`);
  const { data, error } = await client.rpc("campusfind_review_account", { p_item: id });
  if (error) throw new Error("Không tải được tài khoản đang rà soát.");
  if (!data) notFound();
  const account = data as AccountReview;
  const history = await client.from("account_moderation_events").select("id,item_id,action,reason,created_at,ends_at")
    .eq("account_id", account.id).order("created_at", { ascending: false }).order("id").limit(12);
  if (history.error) throw new Error("Không tải được lịch sử xử lý.");
  const limited = activeLimit(account.limited_until);

  return <ReportShell title="Xử lý tài khoản" subtitle="Cảnh báo thành viên hoặc tạm hạn chế hoạt động mới.">
    <Link href="/admin?tab=accounts" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4" />Về danh sách tài khoản vi phạm
    </Link>
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="break-words text-xl font-bold">{account.display_name || "Thành viên"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{accountCode(account.id)}</p></div>
        <span className={`rounded-md px-3 py-1 text-sm font-semibold ${limited ? "bg-warning-light text-warning" : "bg-muted text-muted-foreground"}`}>
          {limited && account.limited_until ? `Hạn chế đến ${formatCampusDateTime(account.limited_until)}` : "Không bị hạn chế"}
        </span>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Tin nguồn: <Link href={`/admin/items/${id}`} className="break-words font-semibold text-primary hover:underline">{account.item_title}</Link></p>
    </section>
    <div className="mt-5 grid items-start gap-5 md:grid-cols-2">
      <section className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">Cảnh báo</h2>
        <p className="text-sm text-muted-foreground">Thành viên sẽ thấy nội dung này ở trang Tổng quan. Cảnh báo không khóa tính năng.</p>
        <AccountModerationForm item={id} kind="WARN" />
      </section>
      <section className="space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-bold">{limited ? "Kết thúc hạn chế" : "Tạm hạn chế"}</h2>
        <p className="text-sm text-muted-foreground">{limited ? "Gỡ hạn chế để thành viên có thể gửi nội dung mới ngay." :
          "Tạm ngừng đăng tin, gửi yêu cầu hoặc báo cáo mới. Thành viên vẫn đăng nhập và tiếp tục bàn giao đang dở. Họ sẽ thấy lý do bạn nhập."}</p>
        <AccountModerationForm key={String(limited)} item={id} kind={limited ? "LIFT" : "LIMIT"} />
      </section>
    </div>
    <section className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
      <h2 className="border-b border-border p-5 text-lg font-bold">Lịch sử xử lý gần đây</h2>
      {!history.data?.length ? <p className="p-5 text-sm text-muted-foreground">Chưa có thao tác xử lý tài khoản này.</p> :
        <ul className="divide-y divide-border">{(history.data as Event[]).map(event => (
          <li className="space-y-1 p-5" key={event.id}>
            <p className="font-semibold">{labels[event.action]} · <time dateTime={event.created_at}>{formatCampusDateTime(event.created_at)}</time></p>
            <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{event.reason}</p>
            {event.ends_at && <p className="text-xs text-muted-foreground">Thời hạn đã đặt: {formatCampusDateTime(event.ends_at)}</p>}
            {event.item_id !== id && <Link href={`/admin/accounts/${event.item_id}`} className="text-xs font-semibold text-primary hover:underline">Xem tin nguồn của lần xử lý này</Link>}
          </li>
        ))}</ul>}
    </section>
  </ReportShell>;
}
