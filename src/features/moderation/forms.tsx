"use client";

import { useActionState } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { changeVisibility, dismissViolation, moderateAccount, submitViolation } from "./actions";
import { violationReasons, type ActionResult } from "./model";

const initial = { message: "" };
const control = "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
function Message({ state }: { state: ActionResult }) {
  if (!state.message) return null;
  return <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm font-semibold text-emerald-800" : "text-sm font-semibold text-destructive"}>{state.message}</p>;
}

export function ReportViolationForm({ item }: { item: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(submitViolation.bind(null, item), initial);
  return (
    <details className="mt-6 rounded-xl border border-border bg-card px-4 py-3 sm:px-6">
      <summary className="cursor-pointer text-sm font-semibold text-muted-foreground hover:text-foreground">
        <Flag aria-hidden="true" className="mr-2 inline size-4" />Báo cáo vi phạm
      </summary>
      {state.ok ? <div className="mt-4"><Message state={state} /></div> : (
        <form action={action} className="mt-4 max-w-xl space-y-3">
          <p className="text-sm text-muted-foreground">Báo cáo chỉ được gửi tới quản trị viên. Không nhập thông tin liên hệ hay bằng chứng sở hữu.</p>
          <label className="block space-y-1 text-sm font-semibold">
            <span>Lý do báo cáo</span>
            <select className={control} name="reason" required defaultValue="">
              <option value="" disabled>Chọn lý do</option>
              {Object.entries(violationReasons).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
            </select>
          </label>
          <label className="block space-y-1 text-sm font-semibold">
            <span>Chi tiết (không bắt buộc)</span>
            <textarea className={control} name="note" rows={3} maxLength={500} />
          </label>
          <Message state={state} />
          <Button type="submit" disabled={pending}>{pending ? "Đang gửi…" : "Gửi báo cáo"}</Button>
        </form>
      )}
    </details>
  );
}

export function DismissViolationForm({ item, report }: { item: string; report: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(dismissViolation.bind(null, item, report), initial);
  return <form action={action} className="space-y-2">
    <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "Đang xử lý…" : "Bỏ qua báo cáo"}</Button>
    <Message state={state} />
  </form>;
}

export function VisibilityForm({ item, hide }: { item: string; hide: boolean }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(changeVisibility.bind(null, item, hide), initial);
  return <form action={action} className="space-y-3">
    <label className="block space-y-1 text-sm font-semibold">
      <span>Lý do {hide ? "ẩn tin" : "gỡ ẩn"}</span>
      <textarea className={control} name="note" rows={3} maxLength={300} required />
    </label>
    <Button type="submit" variant={hide ? "destructive" : "default"} disabled={pending}>{pending ? "Đang lưu…" : hide ? "Ẩn tin khỏi bảng tin" : "Gỡ ẩn tin"}</Button>
    <Message state={state} />
  </form>;
}

export function AccountModerationForm({ item, kind }: { item: string; kind: "WARN" | "LIMIT" | "LIFT" }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(moderateAccount.bind(null, item, kind), initial);
  const label = kind === "WARN" ? "Gửi cảnh báo" : kind === "LIMIT" ? "Hạn chế tài khoản" : "Gỡ hạn chế";
  return <form action={action} className="space-y-3">
    <label className="block space-y-1 text-sm font-semibold">
      <span>{kind === "WARN" ? "Nội dung cảnh báo" : kind === "LIMIT" ? "Lý do hạn chế" : "Lý do gỡ hạn chế"}</span>
      <textarea className={control} name="note" rows={3} maxLength={300} required />
    </label>
    {kind === "LIMIT" && <label className="block space-y-1 text-sm font-semibold">
      <span>Thời hạn</span>
      <select className={control} name="days" defaultValue="1" required>
        <option value="1">1 ngày</option><option value="7">7 ngày</option><option value="30">30 ngày</option>
      </select>
    </label>}
    <Button type="submit" variant={kind === "LIMIT" ? "destructive" : "outline"} disabled={pending}>{pending ? "Đang lưu…" : label}</Button>
    <Message state={state} />
  </form>;
}
