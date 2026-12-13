import Link from "next/link";
import { ArrowRight, Info, User } from "lucide-react";
import { claimNextStep } from "./progress";
import { actorText, type ActorLabels } from "./actors";
import type { ClaimWithItem } from "@/features/workflow/types";
import { participants } from "../workflow/participants";

export function ReportActors({
  item,
  labels,
  viewerId,
  compact = false,
}: {
  item: { id: string; type: string; reporter_id?: string; status: string };
  labels?: ActorLabels;
  viewerId?: string;
  compact?: boolean;
}) {
  const reporterId = labels?.reporter_id ?? item.reporter_id;
  if (!reporterId) return null;
  const lost = item.type === "LOST";
  const done = item.status === "RESOLVED" || item.status === "CLOSED";

  if (compact) return (
    <div className="discovery-actors">
      <p><span><span className="sr-only">Người đăng tin: </span>{actorText(reporterId, labels, viewerId)}</span></p>
      {labels?.respondent_id && <Link href={`/claims/${labels.claim_id}`}><span>Xem chi tiết trao nhận</span><ArrowRight aria-hidden="true" className="size-3.5 shrink-0" /></Link>}
    </div>
  );

  return (
    <div className="mt-4 space-y-2.5 rounded-2xl border border-border/80 bg-secondary/35 p-4 text-sm [overflow-wrap:anywhere] shadow-2xs">
      <div className="flex items-start gap-2">
        <User className="size-4 text-primary shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p>
            <span className="font-semibold">Người đăng tin:</span>{" "}
            {actorText(reporterId, labels, viewerId)}
          </p>
          <p className="text-xs text-muted-foreground">
            {lost
              ? done
                ? "Báo mất · đã nhận lại đồ"
                : "Báo mất · người nhận lại dự kiến"
              : done
              ? "Báo nhặt · đã giao đồ"
              : "Báo nhặt · người giữ và giao đồ"}
          </p>
        </div>
      </div>

      {labels && !labels.respondent_id && reporterId === viewerId && !done && (
        <p className="text-xs text-muted-foreground pl-6">
          {lost
            ? "Chưa chọn phản hồi nhặt được để xác minh."
            : "Chưa duyệt tài khoản nhận đồ."}
        </p>
      )}

      {labels?.respondent_id && (
        <div className="border-t border-border/60 pt-3 pl-6 space-y-2">
          <p>
            <span className="font-semibold">
              {lost
                ? "Người nhặt được / giao đồ"
                : item.status === "RESOLVED" || item.status === "CLOSED"
                ? "Người đã nhận đồ"
                : "Người được duyệt nhận"}
              :
            </span>{" "}
            {actorText(labels.respondent_id, labels, viewerId)}
          </p>
          <div>
            <Link
              className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 py-1.5 text-xs font-bold text-primary shadow-2xs transition-all hover:border-primary hover:bg-primary/5 active:translate-y-0.5 min-h-11 underline"
              href={`/claims/${labels.claim_id}`}
            >
              <span>Xem chi tiết trao nhận</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function ClaimActors({ claim, viewerId }: { claim: ClaimWithItem; viewerId: string }) {
  const { holderId, ownerId, verified } = participants(claim);
  const ready = claim.status === "APPROVED" && verified;
  const parties = ready
    ? [
        { id: holderId, role: "Người giao đồ" },
        { id: ownerId, role: "Người nhận đồ" },
      ]
    : [
        { id: claim.items.reporter_id, role: "Người đăng tin" },
        { id: claim.claimant_id, role: "Người gửi yêu cầu" },
      ];

  return (
    <section aria-label={ready ? "Ai giao, ai nhận" : "Hai bên trong yêu cầu"}>
      <dl className="divide-y divide-border rounded-xl border border-border bg-secondary/30 px-3 sm:px-4">
        {parties.map(({ id, role }) => (
          <div key={id} className="grid gap-x-3 gap-y-0.5 py-3 min-[360px]:grid-cols-[8rem_minmax(0,1fr)]">
            <dt className="text-sm font-medium text-muted-foreground">{role}</dt>
            <dd className="text-base font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">
              {actorText(id, claim.actors, viewerId)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-start gap-2.5 text-base leading-relaxed text-foreground">
        <Info aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
        <p>{claimNextStep(claim, viewerId)}</p>
      </div>
    </section>
  );
}
