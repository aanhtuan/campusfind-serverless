import { formatCampusDate } from "@/lib/dates";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FileSearch,
  Inbox,
  MessageCircle,
  Send,
  Sparkles,
} from "lucide-react";
import { requireUser } from "@/features/auth/server";
import { createClient } from "@/lib/supabase/server";
import { pageNumber } from "@/features/reports/validation";
import { ReportShell } from "@/features/reports/report-ui";
import { Button } from "@/components/ui/button";
import { ListPagination, UnavailableListPage } from "@/components/ui/list-pagination";
import { TypeBadge, WorkflowBadge } from "@/components/ui/badge";
import { loadActorLabels } from "@/features/identity/actors";
import { ClaimActors } from "@/features/identity/actor-summary";
import { workflowStatusLabel } from "./labels";
import { CLAIM_PAGE_SIZE, listClaims } from "./services";
import { canOpenClaimChat } from "./participants";
import { ClaimActivityBadges } from "./claim-activity";

export async function ClaimList({
  incoming,
  rawPage,
}: {
  incoming: boolean;
  rawPage: string | string[] | undefined;
}) {
  const path = incoming ? "/incoming-claims" : "/my-claims";
  const page = pageNumber(rawPage);
  const hrefFor = (number: number) => number === 1 ? path : `${path}?page=${number}`;
  const user = await requireUser(hrefFor(page));
  const client = await createClient();
  const { claims, total } = await listClaims(client, user.id, incoming, page);
  const labels = await loadActorLabels(
    client,
    [],
    claims.map((claim) => claim.id)
  );

  return (
    <ReportShell
      title={incoming ? "Yêu cầu & phản hồi gửi đến" : "Yêu cầu & phản hồi của tôi"}
      subtitle={
        incoming
          ? "Xem và duyệt phản hồi gửi đến tin báo của bạn."
          : "Theo dõi xác minh, lịch hẹn và bàn giao."
      }
    >
      {/* Switcher Tabs: Incoming vs Outgoing */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <nav aria-label="Loại yêu cầu" className="grid w-full grid-cols-2 gap-1 rounded-lg border border-border bg-card p-1 sm:w-auto">
          <Link
            href="/incoming-claims"
            aria-current={incoming ? "page" : undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-2 py-2 text-center text-(length:--tab-label-size) font-semibold transition-colors sm:px-4 ${
              incoming
                ? "bg-primary text-primary-foreground "
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Inbox aria-hidden="true" className="size-4 shrink-0" />
            <span>Gửi đến tôi</span>
          </Link>
          <Link
            href="/my-claims"
            aria-current={!incoming ? "page" : undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-2 py-2 text-center text-(length:--tab-label-size) font-semibold transition-colors sm:px-4 ${
              !incoming
                ? "bg-primary text-primary-foreground "
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Send aria-hidden="true" className="size-4 shrink-0" />
            <span>Tôi đã gửi</span>
          </Link>
        </nav>

        {(page === 1 || claims.length > 0) && <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Sparkles className="size-3.5 text-warning" />
          <span>{total.toLocaleString("vi-VN")} mục</span>
        </div>}
      </div>

      {/* Main Grid or Empty State */}
      {claims.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {claims.map((claim) => {
            const statusLabel = workflowStatusLabel(claim);
            const isCompleted =
              claim.status === "APPROVED" &&
              ["RESOLVED", "CLOSED"].includes(claim.items.status);
            const isPending = claim.status === "PENDING";
            const isApproved = claim.status === "APPROVED";
            const hasChat = canOpenClaimChat(claim);

            return (
              <article
                key={claim.id}
                className="group flex min-w-0 flex-col justify-between rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50 sm:p-4"
              >
                <div>
                  {/* Badges Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                    <TypeBadge type={claim.items.type} />
                    <WorkflowBadge status={claim.status} label={statusLabel} />
                  </div>

                  {/* Title */}
                  <h2 className="mt-3 text-sm font-semibold text-foreground transition-colors group-hover:text-primary [overflow-wrap:anywhere]">
                    <Link
                      href={`/claims/${claim.id}`}
                      className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:ring-ring"
                    >
                      {claim.items.title}
                    </Link>
                  </h2>
                  <ClaimActivityBadges claimId={claim.id} />

                  {/* Actor & Progress Context */}
                  <div className="mt-3">
                    <ClaimActors
                      claim={{
                        ...claim,
                        actors: labels.get(`claim:${claim.id}`),
                      }}
                      viewerId={user.id}
                    />
                  </div>

                  {/* Meta Dates */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5 font-medium">
                      <Calendar aria-hidden="true" className="size-4 text-primary" />
                      <span>Ngày gửi:</span>
                      <time dateTime={claim.created_at} className="font-semibold text-foreground">
                        {formatCampusDate(claim.created_at)}
                      </time>
                    </div>
                  </div>
                </div>

                {/* Bottom Action CTA */}
                <div className="mt-3 border-t border-border pt-3">
                  <Button
                    asChild
                    variant={hasChat && !isCompleted ? "default" : "outline"}
                    className="h-auto min-h-11 w-full justify-center whitespace-normal px-3 py-2 text-center text-sm leading-snug"
                  >
                    <Link href={`/claims/${claim.id}${isApproved ? "#trao-doi" : ""}`} className="gap-2">
                      {hasChat && <MessageCircle aria-hidden="true" className="size-4" />}
                      <span>
                        {isCompleted
                          ? "Xem lịch sử trao trả"
                          : isPending
                          ? incoming
                            ? "Xét duyệt phản hồi / yêu cầu"
                            : "Xem hoặc hủy yêu cầu"
                          : isApproved
                          ? !hasChat
                            ? "Xem xác nhận món đồ"
                            : "Nhắn tin và hẹn bàn giao"
                          : "Xem kết quả"}
                      </span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : page > 1 ? (
        <UnavailableListPage firstPage={path} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card px-6 py-16 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary shadow-2xs">
            {incoming ? (
              <Inbox className="size-8" />
            ) : (
              <FileSearch className="size-8" />
            )}
          </div>
          <h3 className="mt-5 text-base font-semibold text-foreground">
            {incoming
              ? "Chưa có phản hồi hoặc yêu cầu nào gửi đến"
              : "Bạn chưa gửi yêu cầu hoặc phản hồi nào"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
            {incoming
              ? "Khi có thành viên khác báo nhặt được món đồ bạn làm mất, hoặc yêu cầu nhận lại đồ bạn đang giữ, thông tin chi tiết sẽ xuất hiện ngay tại đây."
              : "Khi thấy tin báo đồ thất lạc hoặc nhặt được trên bảng tin, bạn có thể gửi phản hồi riêng tư để kết nối và trao đổi bàn giao an toàn."}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link href="/items" className="gap-2">
                <FileSearch className="size-4" />
                <span>Duyệt bảng tin đồ thất lạc</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {claims.length > 0 && <ListPagination page={page} total={total} pageSize={CLAIM_PAGE_SIZE}
        label="Phân trang yêu cầu và phản hồi" hrefFor={hrefFor} />}
    </ReportShell>
  );
}
