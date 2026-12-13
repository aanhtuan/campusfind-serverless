import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Flag, Handshake, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCampusDate, formatCampusDateTime } from "@/lib/dates";
import { accountCode } from "@/features/identity/actors";
import { activeLimit, type ModeratedAccount } from "@/features/moderation/account";
import { requireModerationAdmin } from "@/features/moderation/server";
import { violationReasons, type Violation } from "@/features/moderation/model";
import { ReportShell } from "@/features/reports/report-ui";
import { pageNumber } from "@/features/reports/validation";
import { issueLabels, issueStatusLabels } from "@/features/workflow/labels";
import { WorkflowButton } from "@/features/workflow/controls";
import { StatusBadge, TypeBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const tabs = [
  { id: "reports", title: "Báo cáo vi phạm", icon: Flag, empty: "Không có báo cáo vi phạm chờ xử lý." },
  { id: "visible", title: "Tin đang hiển thị", icon: Eye, empty: "Chưa có tin nào đang hiển thị." },
  { id: "hidden", title: "Tin đã ẩn", icon: EyeOff, empty: "Chưa có tin nào bị ẩn." },
  { id: "handover", title: "Sự cố bàn giao", icon: Handshake, empty: "Không có sự cố bàn giao cần theo dõi." },
  { id: "accounts", title: "Tài khoản vi phạm", icon: ShieldAlert, empty: "Chưa có tài khoản nào được cảnh báo hoặc hạn chế. Mở một tin trong khu vực kiểm duyệt để xử lý tài khoản người đăng." },
] as const;

type ItemRow = { id: string; title: string; type: string; status: string; created_at: string; moderation_hidden_at: string | null };
type ReportRow = Pick<Violation, "id" | "item_id" | "reason" | "created_at"> & { items: { title: string } };
type IssueRow = { id: string; category: string; status: keyof typeof issueStatusLabels; created_at: string };
const size = 20;
const href = (tab: string, page = 1) => `/admin?tab=${tab}${page > 1 ? `&page=${page}` : ""}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string | string[]; tab?: string | string[] }> }) {
  const params = await searchParams;
  const tab = tabs.find(entry => entry.id === params.tab) ?? tabs[0];
  const page = pageNumber(params.page);
  const start = (page - 1) * size;
  const client = await requireModerationAdmin(href(tab.id, page));
  const visible = () => client.from("items").select("id", { count: "exact", head: true }).is("moderation_hidden_at", null).in("status", ["OPEN", "IN_PROGRESS"]);
  const hidden = () => client.from("items").select("id", { count: "exact", head: true }).not("moderation_hidden_at", "is", null);
  const pending = () => client.from("item_violation_reports").select("id", { count: "exact", head: true }).eq("status", "PENDING");
  const handover = () => client.from("workflow_issues").select("id", { count: "exact", head: true }).neq("status", "RESOLVED");
  const accounts = () => client.rpc("campusfind_moderated_accounts", {}, { count: "exact", head: true });

  const reportsQuery = () => client.from("item_violation_reports").select("id,item_id,reason,created_at,items!inner(title)")
    .eq("status", "PENDING").order("created_at", { ascending: false });
  const issuesQuery = () => client.from("workflow_issues").select("id,category,status,created_at").neq("status", "RESOLVED")
    .order("status", { ascending: false }).order("created_at", { ascending: false });
  const itemsQuery = () => {
    const base = client.from("items").select("id,title,type,status,created_at,moderation_hidden_at");
    return tab.id === "hidden"
      ? base.not("moderation_hidden_at", "is", null).order("moderation_hidden_at", { ascending: false })
      : base.is("moderation_hidden_at", null).in("status", ["OPEN", "IN_PROGRESS"]).order("created_at", { ascending: false });
  };
  const list = tab.id === "accounts"
    ? client.rpc("campusfind_moderated_accounts").order("updated_at", { ascending: false }).order("account_id")
    : (tab.id === "reports" ? reportsQuery() : tab.id === "handover" ? issuesQuery() : itemsQuery()).order("id");
  const [counts, rows] = await Promise.all([
    Promise.all([pending(), visible(), hidden(), handover(), accounts()]),
    list.range(start, start + size),
  ]);
  if (rows.error || counts.some(result => result.error)) throw new Error("Không tải được dữ liệu quản trị.");
  const entries = (rows.data ?? []).slice(0, size);
  const hasNext = (rows.data?.length ?? 0) > size;

  return (
    <ReportShell title="Quản trị CampusFind" subtitle="Rà soát tin báo, xử lý vi phạm và theo dõi sự cố bàn giao.">
      <nav aria-label="Khu vực quản trị" className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
        {tabs.map(({ id, title, icon: Icon }, index) => (
          <Link key={id} href={href(id)} aria-current={tab.id === id ? "page" : undefined}
            className={cn("flex flex-col gap-2 rounded-xl border px-3 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4",
              tab.id === id ? "border-primary bg-primary-light text-primary" : "border-border bg-card hover:border-primary/60")}>
            <span className="flex min-h-8 items-center gap-2 text-xs font-semibold sm:text-sm"><Icon aria-hidden="true" className="size-4 shrink-0" />{title}</span>
            <span className="text-2xl font-bold tabular-nums">{counts[index]?.count ?? 0}</span>
          </Link>
        ))}
      </nav>
      <section aria-labelledby="admin-list" className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-4 sm:px-6">
          <h2 id="admin-list" className="text-lg font-bold">{tab.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{
            tab.id === "reports" ? "Mở tin để xem nội dung, ảnh và lý do thành viên gửi báo cáo."
            : tab.id === "visible" ? "Xem và kiểm duyệt các tin đang xuất hiện trên bảng tin."
            : tab.id === "hidden" ? "Chỉ gỡ ẩn sau khi đã kiểm tra lại nội dung."
            : tab.id === "accounts" ? "Theo dõi các tài khoản từng được xử lý và thời hạn hạn chế còn hiệu lực."
            : "Việc tiếp nhận không tự động khôi phục bàn giao. Hai bên vẫn cần thống nhất tiếp tục."
          }</p>
        </div>
        {!entries.length ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">{tab.empty}</p> : (
          <ul className="divide-y divide-border">
            {tab.id === "reports" ? (entries as unknown as ReportRow[]).map(row => (
              <li key={row.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{row.items.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{violationReasons[row.reason]} · {formatCampusDate(row.created_at)}</p>
                </div>
                <Button asChild size="sm" variant="outline" className="justify-self-start">
                  <Link href={`/admin/items/${row.item_id}?report=${row.id}#bao-cao`}>Xem báo cáo <ArrowRight aria-hidden="true" className="size-4" /></Link>
                </Button>
              </li>
            )) : tab.id === "handover" ? (entries as IssueRow[]).map(row => (
              <li key={row.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
                <div><p className="font-semibold">{issueLabels[row.category] ?? row.category} · {issueStatusLabels[row.status]}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{formatCampusDate(row.created_at)}</p></div>
                {row.status === "OPEN" && <WorkflowButton request={{ action: "acknowledge_issue", data: { issue_id: row.id } }}>Tiếp nhận sự cố</WorkflowButton>}
              </li>
            )) : tab.id === "accounts" ? (entries as ModeratedAccount[]).map(row => (
              <li key={row.account_id} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{row.display_name || "Thành viên"} <span className="text-xs font-normal text-muted-foreground">{accountCode(row.account_id)}</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">{row.limited_until && activeLimit(row.limited_until)
                    ? `Hạn chế đến ${formatCampusDateTime(row.limited_until)}` : "Không bị hạn chế"} · Cập nhật {formatCampusDate(row.updated_at)}</p>
                </div>
                <Button asChild size="sm" variant="outline" className="justify-self-start">
                  <Link href={`/admin/accounts/${row.item_id}`}>Xem hồ sơ xử lý <ArrowRight aria-hidden="true" className="size-4" /></Link>
                </Button>
              </li>
            )) : (entries as ItemRow[]).map(row => (
              <li key={row.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
                <div className="min-w-0">
                  <p className="mb-2 break-words font-semibold">{row.title}</p>
                  <div className="flex flex-wrap items-center gap-2"><TypeBadge type={row.type} showIcon={false} /><StatusBadge status={row.status} showIcon={false} />
                    <span className="text-xs text-muted-foreground">{formatCampusDate(row.moderation_hidden_at ?? row.created_at)}</span></div>
                </div>
                <Button asChild size="sm" variant="outline" className="justify-self-start">
                  <Link href={`/admin/items/${row.id}`}>Xem tin <ArrowRight aria-hidden="true" className="size-4" /></Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {(page > 1 || hasNext) && <nav aria-label="Phân trang quản trị" className="mt-5 flex flex-wrap items-center gap-3">
        {page > 1 && <Button asChild size="sm" variant="outline"><Link href={href(tab.id, page - 1)}>Trang trước</Link></Button>}
        <span className="text-sm text-muted-foreground">Trang {page}</span>
        {hasNext && <Button asChild size="sm" variant="outline"><Link href={href(tab.id, page + 1)}>Trang sau</Link></Button>}
      </nav>}
    </ReportShell>
  );
}
