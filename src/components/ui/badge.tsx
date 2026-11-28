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
          ? "bg-rose-100 text-rose-950 border border-rose-400 "
          : "bg-emerald-100 text-emerald-950 border border-emerald-400 ",
        className
      )}
      {...props}
    >
      {showIcon && (
        isLost ? (
          <HelpCircle aria-hidden="true" className="size-3.5 stroke-[2.8] text-rose-700" />
        ) : (
          <Sparkles aria-hidden="true" className="size-3.5 stroke-[2.8] text-emerald-700" />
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
        isOpen && "bg-amber-100 text-amber-950 border border-amber-300 ",
        isResolved && "bg-emerald-100 text-emerald-950 border border-emerald-300 ",
        isInProgress && "bg-sky-100 text-sky-950 border border-sky-300",
        !isOpen && !isResolved && !isInProgress && "bg-slate-100 text-slate-800 border border-slate-300",
        className
      )}
      {...props}
    >
      {showIcon && (
        isOpen || isInProgress ? (
          <Clock aria-hidden="true" className="size-3 stroke-[2.4] text-amber-700" />
        ) : isResolved ? (
          <CheckCircle2 aria-hidden="true" className="size-3 stroke-[2.4] text-emerald-700" />
        ) : (
          <XCircle aria-hidden="true" className="size-3 stroke-[2.4] text-slate-500" />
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
        isPending && "bg-amber-100 text-amber-950 border border-amber-300 ",
        isApproved && "bg-emerald-100 text-emerald-950 border border-emerald-300 ",
        isRejected && "bg-rose-100 text-rose-950 border border-rose-300 ",
        isCancelled && "bg-slate-100 text-slate-700 border border-slate-300",
        !isPending && !isApproved && !isRejected && !isCancelled && "bg-emerald-100 text-emerald-950 border border-emerald-300 ",
        className
      )}
      {...props}
    >
      {isPending ? (
        <Clock aria-hidden="true" className="size-3 stroke-[2.4] text-amber-700" />
      ) : isApproved ? (
        <CheckCircle2 aria-hidden="true" className="size-3 stroke-[2.4] text-emerald-700" />
      ) : isRejected || isCancelled ? (
        <XCircle aria-hidden="true" className="size-3 stroke-[2.4] text-rose-600" />
      ) : (
        <Sparkles aria-hidden="true" className="size-3 stroke-[2.4] text-emerald-700" />
      )}
      <span>{label || status}</span>
    </span>
  );
}
