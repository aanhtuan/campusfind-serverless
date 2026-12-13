import Link from "next/link";
import { Bell, CalendarDays, ChevronRight, Inbox, MessageCircle } from "lucide-react";
import { ListPagination, UnavailableListPage } from "@/components/ui/list-pagination";
import { requireUser } from "@/features/auth/server";
import { ReportShell } from "@/features/reports/report-ui";
import { pageNumber } from "@/features/reports/validation";
import { activityHref, activityLabels, type ActivityRef } from "@/features/workflow/activity-types";
import { RefreshActivityInbox } from "@/features/workflow/claim-activity";
import { formatCampusDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

const pageSize = 20;
const icons = { REQUEST: Inbox, MESSAGE: MessageCircle, APPOINTMENT: CalendarDays };
const hrefFor = (page: number) => page === 1 ? "/notifications" : `/notifications?page=${page}`;
type Activity = ActivityRef & {
  unread: boolean;
  updated_at: string;
  claims: { items: { title: string; type: "FOUND" | "LOST" } };
};

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = pageNumber((await searchParams).page);
  await requireUser(hrefFor(page));
  const client = await createClient();
  const start = (page - 1) * pageSize;
  const result = await client.from("claim_activity")
    .select("claim_id,kind,unread,updated_at,claims!inner(items!inner(title,type))", { count: "exact" })
    .order("unread", { ascending: false }).order("updated_at", { ascending: false })
    .order("claim_id").order("kind")
    .range(start, start + pageSize - 1)
    .overrideTypes<Activity[], { merge: false }>();
  if (result.error && result.error.code !== "PGRST103") throw new Error("Could not load claim notifications.");
  const entries = result.data ?? [];
  return (
    <ReportShell title="Thông báo" subtitle="Xem yêu cầu, tin nhắn và lịch hẹn liên quan đến các món đồ của bạn.">
      <RefreshActivityInbox />
      {entries.length ? (
        <>
          <ul aria-label="Thông báo bàn giao" className="space-y-3">
            {entries.map((entry) => {
              const Icon = icons[entry.kind];
              const item = entry.claims.items;
              const label = entry.kind === "REQUEST"
                ? item.type === "FOUND" ? "Có yêu cầu nhận đồ" : "Có phản hồi nhặt được đồ"
                : entry.kind === "MESSAGE" ? "Có tin nhắn" : activityLabels[entry.kind];
              return (
                <li key={`${entry.claim_id}:${entry.kind}`}>
                  <Link href={activityHref(entry)} prefetch={false}
                    className={`flex min-h-14 items-start gap-3 rounded-2xl border p-4 hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring sm:px-5 ${entry.unread ? "border-primary/35 bg-primary/5" : "border-border bg-card"}`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-base font-bold leading-snug">{label}</span>
                        {entry.unread && <span className="rounded-full bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">Chưa xem</span>}
                      </span>
                      <span className="mt-1 block text-base leading-snug [overflow-wrap:anywhere]">{item.title}</span>
                      <time dateTime={entry.updated_at} className="mt-1 block text-sm text-muted-foreground">{formatCampusDateTime(entry.updated_at)}</time>
                    </span>
                    <ChevronRight aria-hidden="true" className="mt-2 size-5 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <ListPagination label="Trang thông báo" unit="thông báo" page={page} pageSize={pageSize} total={result.count ?? 0} hrefFor={hrefFor} />
        </>
      ) : page > 1 ? <UnavailableListPage firstPage={hrefFor(1)} /> : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <Bell aria-hidden="true" className="mx-auto size-7 text-primary" />
          <h2 className="mt-3 text-xl font-bold">Chưa có thông báo</h2>
          <p className="mt-2 text-base text-muted-foreground">Khi có yêu cầu hoặc tin nhắn gửi đến, bạn sẽ thấy ở đây.</p>
        </div>
      )}
    </ReportShell>
  );
}
