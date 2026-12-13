"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, LockKeyhole } from "lucide-react";
import { WorkflowButton } from "./controls";

export function RefreshWhileVerifying() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = window.setInterval(refresh, 5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}

export function FoundClaimConfirmation({ claimId, isHolder }: { claimId: string; isHolder: boolean }) {
  return (
    <section id="trao-doi" aria-labelledby="confirm-match-title" className="mt-6 scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="confirm-match-title" className="flex items-center gap-2 text-xl font-bold">
        <LockKeyhole aria-hidden="true" className="size-5 shrink-0 text-primary" />
        Xác nhận đúng món đồ
      </h2>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        Chat và lịch hẹn sẽ mở khi cả người giao và người nhận đều xác nhận đúng món đồ.
      </p>
      <ul aria-label="Trạng thái xác nhận món đồ" className="my-4 grid gap-2 text-base sm:grid-cols-2">
        <li className="flex items-start gap-2 rounded-xl border border-success-border bg-success-light p-3 text-success">
          <CheckCircle2 aria-hidden="true" className="mt-1 size-4 shrink-0" />
          <span><strong>Người giao{isHolder && " (Bạn)"}</strong><br />Đã đối chiếu bằng chứng</span>
        </li>
        <li className="flex items-start gap-2 rounded-xl border border-border bg-muted/25 p-3">
          <Clock aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />
          <span><strong>Người nhận{!isHolder && " (Bạn)"}</strong><br />Chờ xác nhận đây là đồ của mình</span>
        </li>
      </ul>
      {!isHolder && (
        <WorkflowButton
          variant="default"
          className="h-auto min-h-12 whitespace-normal px-4 py-2.5 text-base leading-snug"
          request={{ action: "confirm_claim_owner", data: { claim_id: claimId } }}
        >
          Xác nhận đây là đồ của tôi
        </WorkflowButton>
      )}
    </section>
  );
}
