import Link from "next/link";
import { ArrowRight, FileText, HeartHandshake, Inbox, PlusCircle, Search, ShieldCheck } from "lucide-react";
import { requireUser } from "@/features/auth/server";
import { createClient } from "@/lib/supabase/server";
import { CampusHeader } from "@/components/layout/campus-header";
import { CampusFooter } from "@/components/layout/campus-footer";
import { Button } from "@/components/ui/button";
import { AccountNotice } from "@/features/moderation/account-notice";
import { getAccountModerationNotice } from "@/features/moderation/account";

export const dynamic = "force-dynamic";
const actions = [
  { href: "/my-reports", icon: FileText, title: "Tin báo của tôi", description: "Xem, chỉnh sửa tin báo và bổ sung ảnh món đồ." },
  { href: "/incoming-claims", icon: Inbox, title: "Phản hồi gửi đến", description: "Xem yêu cầu nhận đồ và đối chiếu bằng chứng riêng." },
  { href: "/my-claims", icon: HeartHandshake, title: "Yêu cầu & phản hồi của tôi", description: "Theo dõi xác minh, lịch hẹn và xác nhận bàn giao." },
  { href: "/items", icon: Search, title: "Bảng tin toàn trường", description: "Tiếp tục tìm kiếm trong các tin mất và nhặt được." },
];

export default async function Page() {
  const user = await requireUser("/dashboard");
  const client = await createClient();
  const [{ data: profile, error }, notice] = await Promise.all([
    client.from("profiles").select("display_name, role").eq("id", user.id).maybeSingle(),
    getAccountModerationNotice(client),
  ]);
  const displayName = profile?.display_name || "Thành viên Campus";

  return (
    <div className="flex min-h-screen flex-col">
      <CampusHeader authenticated userEmail={user.email} displayName={profile?.display_name} />
      <main id="main-content" className="page-width flex-1 py-10 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-8"><div><h1 className="text-3xl font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-4xl">Xin chào, {displayName}!</h1><p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Tin báo, phản hồi và những cuộc hẹn nhận lại — tất cả trong không gian của bạn.</p></div><Button asChild><Link href="/items/new"><PlusCircle aria-hidden="true" />Đăng tin báo mới</Link></Button></div>
        {(notice?.warning || notice?.limited_until) && <div className="mt-6"><AccountNotice notice={notice} /></div>}
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_320px]">
          <section aria-labelledby="actions-heading"><h2 id="actions-heading" className="text-lg font-semibold">Bạn muốn tiếp tục từ đâu?</h2><div className="mt-4 divide-y divide-border">{actions.map(({ href, icon: Icon, title, description }) => <Link key={href} href={href} className="group flex min-h-28 items-center gap-4 py-6"><Icon aria-hidden="true" className="size-6 shrink-0 text-primary" /><span className="min-w-0 flex-1"><h3 className="text-base font-semibold group-hover:text-primary">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p></span><ArrowRight aria-hidden="true" className="size-5 shrink-0 text-primary" /></Link>)}</div></section>
          <aside className="rounded-xl border border-border bg-card p-6" aria-labelledby="profile-heading"><h2 id="profile-heading" className="text-base font-semibold">Tài khoản của bạn</h2>{error || !profile ? <p role="alert" className="mt-4 text-sm text-destructive">Không thể tải thông tin hồ sơ. Vui lòng tải lại trang để thử lại.</p> : <dl className="mt-6 space-y-5"><div><dt className="text-xs text-muted-foreground">Tên hiển thị</dt><dd className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{profile.display_name || "Chưa đặt tên"}</dd></div><div><dt className="text-xs text-muted-foreground">Email tài khoản</dt><dd className="mt-1 text-sm [overflow-wrap:anywhere]">{user.email || "Email không khả dụng"}</dd></div><div><dt className="text-xs text-muted-foreground">Vai trò</dt><dd className="mt-1 text-sm">{profile.role === "ADMIN" ? "Quản trị viên" : profile.role === "USER" ? "Thành viên" : profile.role}</dd></div></dl>}<div className="mt-6 flex gap-2 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground"><ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-primary" />Chỉ chia sẻ thông tin liên hệ khi bạn đồng ý và sẵn sàng bàn giao.</div></aside>
        </div>
      </main>
      <CampusFooter />
    </div>
  );
}
