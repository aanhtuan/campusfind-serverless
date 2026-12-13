import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { formatCampusDate, formatCampusDateTime } from "@/lib/dates";
import type { AccountModerationNotice } from "./account";

export function AccountNotice({ notice, restrictionOnly = false }: { notice: AccountModerationNotice | null; restrictionOnly?: boolean }) {
  if (!notice || (!notice.limited_until && (restrictionOnly || !notice.warning))) return null;
  return (
    <section aria-label="Thông báo về tài khoản" className="space-y-3 rounded-xl border border-warning-border bg-warning-light p-4 text-sm text-warning sm:p-5">
      {notice.limited_until && (
        <div className="space-y-1.5">
          <h2 className="flex items-center gap-2 font-bold"><ShieldAlert aria-hidden="true" className="size-5" />Tài khoản đang bị hạn chế</h2>
          <p>Đến <time dateTime={notice.limited_until} className="font-semibold">{formatCampusDateTime(notice.limited_until)}</time>, bạn không thể đăng tin, gửi yêu cầu nhận đồ, phản hồi nhặt được hoặc báo cáo vi phạm mới.</p>
          {notice.limit_reason && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]"><strong>Lý do:</strong> {notice.limit_reason}</p>}
          <p>Bạn vẫn có thể theo dõi và tiếp tục các cuộc bàn giao đang diễn ra.</p>
        </div>
      )}
      {!restrictionOnly && notice.warning && (
        <div className="space-y-1.5">
          <h2 className="flex items-center gap-2 font-bold"><ShieldAlert aria-hidden="true" className="size-5" />Cảnh báo từ quản trị viên</h2>
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{notice.warning.reason}</p>
          <p className="text-xs"><time dateTime={notice.warning.created_at}>{formatCampusDate(notice.warning.created_at)}</time></p>
        </div>
      )}
      {restrictionOnly && <Link className="inline-block font-semibold underline" href="/dashboard">Về Tổng quan</Link>}
    </section>
  );
}
