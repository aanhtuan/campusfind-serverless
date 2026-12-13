import { loadActorLabels } from "@/features/identity/actors";
import Link from "next/link";
import { FileText, PlusCircle } from "lucide-react";
import { requireUser } from "@/features/auth/server";
import { createClient } from "@/lib/supabase/server";
import { ownReports } from "@/features/reports/services";
import { PAGE_SIZE } from "@/features/reports/types";
import { pageNumber } from "@/features/reports/validation";
import { ReportCard, ReportShell } from "@/features/reports/report-ui";
import { Button } from "@/components/ui/button";
import { ListPagination, UnavailableListPage } from "@/components/ui/list-pagination";

export const dynamic = "force-dynamic";

const reportsUrl = (page: number) => page === 1 ? "/my-reports" : `/my-reports?page=${page}`;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = pageNumber((await searchParams).page);
  const user = await requireUser(reportsUrl(page));
  const client = await createClient();
  const { reports, total } = await ownReports(client, user.id, page);
  const labels = await loadActorLabels(client, reports.map(report => report.id));

  return (
    <ReportShell
      title="Báo cáo của tôi"
      subtitle="Theo dõi các tin báo mất hoặc nhặt được của bạn, bao gồm cả các báo cáo đang mở và đã hoàn tất trao trả."
    >
      {reports.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((report) => (
            <ReportCard key={report.id} report={report} labels={labels.get(`item:${report.id}`)} viewerId={user.id} />
          ))}
        </div>
      ) : page > 1 ? (
        <UnavailableListPage firstPage={reportsUrl(1)} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center shadow-2xs">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
            <FileText className="size-7" />
          </div>
          <h2 className="mt-5 text-xl font-bold text-foreground">
            Bạn chưa có tin báo nào
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
            Khi bạn đăng tin báo mất hoặc nhặt được đồ, toàn bộ lịch sử và tiến độ xử lý sẽ được lưu trữ tại đây.
          </p>
          <div className="mt-6">
            <Button asChild size="lg" className="rounded-xl">
              <Link href="/items/new" className="gap-2">
                <PlusCircle className="size-4" />
                <span>Tạo tin báo đầu tiên</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {reports.length > 0 && <ListPagination page={page} total={total} pageSize={PAGE_SIZE}
        label="Phân trang báo cáo của tôi" unit="tin báo" hrefFor={reportsUrl} />}
    </ReportShell>
  );
}
