import * as React from "react";
import { CheckCircle2, Clock, HelpCircle, Sparkles, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TypeBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  type: "LOST" | "FOUND" | string;
  showIcon?: boolean;
}

export function TypeBadge({ type, showIcon = true, className, ...props }: TypeBadgeProps) {
  const isLost = type.toUpperCase() === "LOST";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold",
        isLost
          ? "bg-danger-light text-destructive border border-danger-border "
          : "bg-success-light text-success border border-success-border ",
        className
      )}
      {...props}
    >
      {showIcon && (
        isLost ? (
          <HelpCircle aria-hidden="true" className="size-3.5 stroke-[2.8] text-destructive" />
        ) : (
          <Sparkles aria-hidden="true" className="size-3.5 stroke-[2.8] text-success" />
        )
      )}
      <span>{isLost ? "Báo mất" : "Nhặt được"}</span>
    </span>
  );
}

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: "OPEN" | "RESOLVED" | "CLOSED" | string;
  showIcon?: boolean;
}

export function StatusBadge({ status, showIcon = true, className, ...props }: StatusBadgeProps) {
  const upper = status.toUpperCase();
  const isOpen = upper === "OPEN";
  const isResolved = upper === "RESOLVED";
  const isInProgress = upper === "IN_PROGRESS";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all",
        isOpen && "bg-warning-light text-warning border border-warning-border ",
        isResolved && "bg-success-light text-success border border-success-border ",
        isInProgress && "bg-info-light text-info border border-info-border",
        !isOpen && !isResolved && !isInProgress && "bg-muted text-muted-foreground border border-border",
        className
      )}
      {...props}
    >
      {showIcon && (
        isOpen || isInProgress ? (
          <Clock aria-hidden="true" className="size-3 stroke-[2.4] text-warning" />
        ) : isResolved ? (
          <CheckCircle2 aria-hidden="true" className="size-3 stroke-[2.4] text-success" />
        ) : (
          <XCircle aria-hidden="true" className="size-3 stroke-[2.4] text-muted-foreground" />
        )
      )}
      <span>
        {isOpen ? "Đang tìm kiếm" : isInProgress ? "Đang bàn giao" : isResolved ? "Đã trao lại" : upper === "CLOSED" ? "Đã đóng" : status.replaceAll("_", " ")}
      </span>
    </span>
  );
}

export interface WorkflowBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | string;
  label?: string;
}

export function WorkflowBadge({ status, label, className, ...props }: WorkflowBadgeProps) {
  const upper = status.toUpperCase();
  const isPending = upper === "PENDING";
  const isApproved = upper === "APPROVED";
  const isRejected = upper === "REJECTED";
  const isCancelled = upper === "CANCELLED";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all",
        isPending && "bg-warning-light text-warning border border-warning-border ",
        isApproved && "bg-success-light text-success border border-success-border ",
        isRejected && "bg-danger-light text-destructive border border-danger-border ",
        isCancelled && "bg-muted text-muted-foreground border border-border",
        !isPending && !isApproved && !isRejected && !isCancelled && "bg-success-light text-success border border-success-border ",
        className
      )}
      {...props}
    >
      {isPending ? (
        <Clock aria-hidden="true" className="size-3 stroke-[2.4] text-warning" />
      ) : isApproved ? (
        <CheckCircle2 aria-hidden="true" className="size-3 stroke-[2.4] text-success" />
      ) : isRejected || isCancelled ? (
        <XCircle aria-hidden="true" className="size-3 stroke-[2.4] text-destructive" />
      ) : (
        <Sparkles aria-hidden="true" className="size-3 stroke-[2.4] text-success" />
      )}
      <span>{label || status}</span>
    </span>
  );
}
