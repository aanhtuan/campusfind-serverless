import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { formatCampusDate } from "@/lib/dates";
import { requireModerationAdmin } from "@/features/moderation/server";
import { violationReasons, violationStatuses, type Violation } from "@/features/moderation/model";
import { DismissViolationForm, VisibilityForm } from "@/features/moderation/forms";
import { reportId } from "@/features/reports/validation";
import { ReportShell } from "@/features/reports/report-ui";
import { TypeBadge, StatusBadge } from "@/components/ui/badge";
import { DiscoveryPhotos } from "@/features/discovery/photo-gallery";
import { categoryLabel } from "@/features/reports/category-labels";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const fields = "id,item_id,reason,note,status,created_at,decided_at";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ report?: string }> }) {
  const [{ id }, { report }] = await Promise.all([params, searchParams]);
  const client = await requireModerationAdmin(`/admin/items/${id}`);
  if (!reportId.safeParse(id).success) notFound();
  const [itemResult, reports, selected, history, account] = await Promise.all([
    client.from("items").select("id,title,type,status,description,location,category,moderation_hidden_at").eq("id", id).maybeSingle(),
    client.from("item_violation_reports").select(fields).eq("item_id", id).order("status", { ascending: false })
      .order("created_at", { ascending: false }).order("id").limit(12),
    reportId.safeParse(report).success ? client.from("item_violation_reports").select(fields).eq("item_id", id).eq("id", report!).maybeSingle() : null,
    client.from("item_moderation_events").select("id,action,note,created_at").eq("item_id", id).order("created_at", { ascending: false }).order("id").limit(5),
    client.rpc("campusfind_review_account", { p_item: id }),
  ]);
  if (itemResult.error || reports.error || selected?.error || history.error || account.error) throw new Error("Không tải được thông tin kiểm duyệt.");
  const item = itemResult.data;
  if (!item) notFound();
  const queue = (reports.data ?? []) as Violation[];
  const selectedReport = selected?.data as Violation | null | undefined;
  const entries = selectedReport ? [selectedReport, ...queue.filter(row => row.id !== selectedReport.id)] : queue;
  const hidden = Boolean(item.moderation_hidden_at);
  const canHide = item.status === "OPEN" || item.status === "IN_PROGRESS";

  return <ReportShell title="Kiểm duyệt tin báo" subtitle="Xem nội dung được đăng và các báo cáo liên quan tới tin này.">
    <Link href={`/admin?tab=${report ? "reports" : hidden ? "hidden" : "visible"}`} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4" />Về trang quản trị
    </Link>
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.66fr)]">
      <div className="min-w-0">
        <article className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap gap-2"><TypeBadge type={item.type} /><StatusBadge status={item.status} />
            {hidden && <span className="rounded-md bg-warning-light px-2 py-1 text-xs font-bold text-warning">Đang ẩn</span>}
          </div>
          <h2 className="break-words text-xl font-bold">{item.title}</h2>
          <p className="break-words text-sm text-muted-foreground">{categoryLabel(item.category)} · {item.location}</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{item.description || "Tin này không có mô tả."}</p>
        </article>
        <DiscoveryPhotos itemId={item.id} />
        <section id="bao-cao" className="mt-5 scroll-mt-6 overflow-hidden rounded-xl border border-border bg-card">
          <h2 className="border-b border-border p-4 text-lg font-bold">Báo cáo vi phạm gần đây</h2>
          {!entries.length ? <p className="p-4 text-sm text-muted-foreground">Chưa có báo cáo vi phạm cho tin này.</p> : (
            <ul className="divide-y divide-border">
              {entries.map(row => <li className="space-y-2 p-4" key={row.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{violationReasons[row.reason]}</p>
                  <span className={`rounded-md px-2 py-1 text-xs font-semibold ${row.status === "PENDING" ? "bg-warning-light text-warning" : "bg-muted text-muted-foreground"}`}>{violationStatuses[row.status]}</span>
                </div>
                <p className="text-xs text-muted-foreground">{formatCampusDate(row.created_at)}</p>
                {row.note && <p className="whitespace-pre-wrap break-words text-sm">{row.note}</p>}
                {row.status === "PENDING" && <DismissViolationForm item={id} report={row.id} />}
              </li>)}
            </ul>
          )}
        </section>
      </div>
      <aside className="space-y-5">
        {account.data && <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold">Tài khoản người đăng</h2>
          <p className="text-sm text-muted-foreground">Xem lịch sử, gửi cảnh báo hoặc tạm hạn chế người đăng tin này.</p>
          <Button asChild size="sm" variant="outline"><Link href={`/admin/accounts/${id}`}>Xử lý tài khoản</Link></Button>
        </section>}
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold">Hiển thị trên bảng tin</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{hidden ? "Gỡ ẩn sẽ đưa tin trở lại bảng tin nếu tin còn hiệu lực." :
            canHide ? "Ẩn tin sẽ xử lý các báo cáo đang chờ và ngừng nhận yêu cầu mới. Các cuộc bàn giao đã mở vẫn tiếp tục." : "Tin này đã kết thúc và không xuất hiện trên bảng tin."}</p>
          {(hidden || canHide) && <VisibilityForm key={String(hidden)} item={id} hide={!hidden} />}
        </section>
        {!!history.data?.length && <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-3 font-bold">Lịch sử kiểm duyệt gần đây</h2>
          <ul className="divide-y divide-border">
            {history.data.map(event => <li key={event.id} className="space-y-1 py-3">
              <p className="text-sm font-semibold">{event.action === "HIDE" ? "Đã ẩn tin" : "Đã gỡ ẩn"} · {formatCampusDate(event.created_at)}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{event.note}</p>
            </li>)}
          </ul>
        </section>}
      </aside>
    </div>
  </ReportShell>;
}
