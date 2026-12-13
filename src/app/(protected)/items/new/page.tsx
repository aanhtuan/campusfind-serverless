import { requireUser } from "@/features/auth/server";
import { ReportForm } from "@/features/reports/report-form";
import { ReportShell } from "@/features/reports/report-ui";
import { createClient } from "@/lib/supabase/server";
import { AccountNotice } from "@/features/moderation/account-notice";
import { getAccountModerationNotice } from "@/features/moderation/account";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireUser("/items/new");
  const notice = await getAccountModerationNotice(await createClient());
  return (
    <ReportShell
      title="Báo mất hoặc nhặt được đồ"
      subtitle="Bạn vừa để quên đồ hay nhặt được tài sản trong trường? Hãy điền thông tin bên dưới để cộng đồng cùng hỗ trợ."
    >
      {notice?.limited_until ? <AccountNotice notice={notice} restrictionOnly /> : <ReportForm />}
    </ReportShell>
  );
}
