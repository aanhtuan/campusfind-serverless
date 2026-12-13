import Link from "next/link";
import { ArrowRight, FileText, HeartHandshake, Inbox, Plus, Search, ShieldCheck } from "lucide-react";
import { requireUser } from "@/features/auth/server";
import { createClient } from "@/lib/supabase/server";
import { CampusHeader } from "@/components/layout/campus-header";
import { CampusFooter } from "@/components/layout/campus-footer";
import { Button } from "@/components/ui/button";
import { AccountNotice } from "@/features/moderation/account-notice";
import { getAccountModerationNotice } from "@/features/moderation/account";

export const dynamic = "force-dynamic";

const actions = [
  { href: "/incoming-claims", icon: Inbox, title: "Phản hồi gửi đến", description: "Đối chiếu thông tin và duyệt yêu cầu nhận đồ." },
  { href: "/my-claims", icon: HeartHandshake, title: "Yêu cầu đã gửi", description: "Theo dõi xác minh, lịch hẹn và bàn giao." },
  { href: "/my-reports", icon: FileText, title: "Tin báo của tôi", description: "Chỉnh sửa tin đã đăng hoặc bổ sung ảnh." },
  { href: "/items", icon: Search, title: "Bảng tin toàn trường", description: "Tìm trong các tin báo mất và nhặt được." },
];

export default async function Page() {
  const user = await requireUser("/dashboard");
  const client = await createClient();
  const [{ data: profile, error }, notice] = await Promise.all([
    client.from("profiles").select("display_name, role").eq("id", user.id).maybeSingle(),
    getAccountModerationNotice(client),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <CampusHeader authenticated userEmail={user.email} displayName={profile?.display_name} />
      <main id="main-content" className="feed-width flex-1 pt-6 pb-12 sm:pt-9 sm:pb-16">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b border-border pb-4 sm:pb-5">
          <h1 id="dashboard-title" className="page-title">Tổng quan</h1>
          <Button asChild className="rounded-sm">
            <Link href="/items/new"><Plus aria-hidden="true" />Đăng tin mới</Link>
          </Button>
        </header>

        {(notice?.warning || notice?.limited_until) && (
          <div className="mt-5"><AccountNotice notice={notice} /></div>
        )}

        <div className="mt-6 grid items-start gap-7 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-8 lg:gap-10">
          <section className="min-w-0" aria-labelledby="actions-heading">
            <h2 id="actions-heading" className="mb-3 text-sm font-semibold">Tin báo và bàn giao</h2>
            <ul className="divide-y divide-border border-y border-border">
              {actions.map(({ href, icon: Icon, title, description }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group grid min-h-17 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-2 py-3 transition-colors hover:bg-card focus-visible:bg-card focus-visible:-outline-offset-2 sm:gap-4 sm:px-3"
                  >
                    <Icon aria-hidden="true" className="size-[18px] text-muted-foreground group-hover:text-foreground" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-snug">{title}</span>
                      <span className="mt-1 block text-sm leading-normal text-muted-foreground">{description}</span>
                    </span>
                    <ArrowRight aria-hidden="true" className="size-4 text-muted-foreground group-hover:text-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <aside className="min-w-0" aria-labelledby="profile-heading">
            <h2 id="profile-heading" className="mb-3 text-sm font-semibold">Tài khoản</h2>
            {error || !profile ? (
              <p role="alert" className="border-y border-border py-4 text-sm text-destructive">
                Không thể tải thông tin hồ sơ. Vui lòng tải lại trang để thử lại.
              </p>
            ) : (
              <dl className="divide-y divide-border border-y border-border text-sm">
                <div className="py-2.5">
                  <dt className="text-xs text-muted-foreground">Tên hiển thị</dt>
                  <dd className="mt-1 font-semibold wrap-anywhere">{profile.display_name || "Chưa đặt tên"}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd className="mt-1 wrap-anywhere">{user.email || "Email không khả dụng"}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-xs text-muted-foreground">Vai trò</dt>
                  <dd className="mt-1">{profile.role === "ADMIN" ? "Quản trị viên" : profile.role === "USER" ? "Thành viên" : "Chưa xác định"}</dd>
                </div>
              </dl>
            )}
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Chỉ chia sẻ thông tin liên hệ khi bạn đồng ý và sẵn sàng bàn giao.
            </p>
          </aside>
        </div>
      </main>
      <CampusFooter />
    </div>
  );
}
