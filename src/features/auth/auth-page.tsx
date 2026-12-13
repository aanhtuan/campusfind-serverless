import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { CampusBrand } from "@/components/layout/campus-brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AuthForm } from "./auth-form";

type Query = Promise<Record<string, string | string[] | undefined>>;

export async function AuthPage({ mode, searchParams }: { mode: "login" | "register" | "verify"; searchParams: Query }) {
  const query = await searchParams;
  const isLogin = mode === "login", isRegister = mode === "register", isVerify = mode === "verify";
  const next = typeof query.next === "string" ? query.next : undefined;
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-background">
        <div className="header-width header-row justify-between">
          <CampusBrand />
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/items" aria-label="Bảng tin tìm đồ" className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary"><ArrowLeft aria-hidden="true" className="size-4" />Bảng tin</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main-content" className="flex flex-1 items-center">
        <div className="auth-layout">
          <div className="auth-story"><div><h2>Quản lý tin báo<br />và yêu cầu nhận đồ.</h2><p>{isLogin ? "Theo dõi phản hồi, kiểm tra yêu cầu nhận đồ và cập nhật lịch bàn giao trong tài khoản của bạn." : isRegister ? "Tạo tài khoản để đăng tin báo mất, tin nhặt được đồ và gửi yêu cầu nhận đồ." : "Xác minh email để sử dụng các chức năng đăng tin và gửi yêu cầu nhận đồ."}</p><div className="auth-promise"><ShieldCheck aria-hidden="true" className="size-5 shrink-0" /><span>Bằng chứng sở hữu được gửi riêng.</span></div></div><p>CampusFind · Tìm đồ thất lạc trong trường</p></div>
          <div className="auth-form-panel"><h1 className="page-title">{isLogin ? "Đăng nhập" : isRegister ? "Tạo tài khoản" : "Xác minh email"}</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{isLogin ? "Nhập email và mật khẩu tài khoản của bạn." : isRegister ? "Đăng ký bằng email và mật khẩu." : "Kiểm tra hộp thư và làm theo hướng dẫn."}</p>
            {!isVerify && <nav className="auth-tabs" aria-label="Đăng nhập hoặc đăng ký"><Link href={`/login${suffix}`} aria-current={isLogin ? "page" : undefined}>Đăng nhập</Link><Link href={`/register${suffix}`} aria-current={isRegister ? "page" : undefined}>Đăng ký tài khoản</Link></nav>}
            <div className={isVerify ? "mt-6" : undefined}><AuthForm mode={mode} next={next} reason={typeof query.reason === "string" ? query.reason : undefined} loggedOut={query.loggedOut === "1"} /></div>
          </div>
        </div>
      </main>
      <footer className="px-5 py-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} CampusFind</footer>
    </div>
  );
}
