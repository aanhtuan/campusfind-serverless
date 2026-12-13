"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Inbox,
  ShieldCheck,
  HeartHandshake,
  House,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { LogoutButton } from "@/features/auth/logout-button";
import { CampusBrand } from "./campus-brand";
import { ThemeToggle } from "./theme-toggle";
import { ClaimActivityBell } from "@/features/workflow/claim-activity";

interface CampusHeaderProps {
  authenticated?: boolean;
  userEmail?: string | null;
  displayName?: string | null;
}

export function CampusSearch({ label = "Tìm đồ thất lạc" }: { label?: string }) {
  return (
    <form method="get" action="/items" className="campus-search" aria-label={label}>
      <button type="submit" aria-label="Tìm kiếm"><Search aria-hidden="true" /></button>
      <input type="search" aria-label={label} name="q" maxLength={120} enterKeyHint="search" placeholder="Tìm món đồ…" />
    </form>
  );
}

export function CampusHeader({
  authenticated = false,
  userEmail,
  displayName
}: CampusHeaderProps) {
  const pathname = usePathname();
  const menuButton = useRef<HTMLButtonElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMobileMenuOpen(false); menuButton.current?.focus(); }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [mobileMenuOpen]);
  const [admin, setAdmin] = useState(false);
  const [accountName, setAccountName] = useState<string | null>(null);
  useEffect(() => {
    if (!authenticated) return;
    const client = createClient();
    let disposed = false;
    let generation = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const check = async () => {
      const ticket = ++generation;
      try {
        const { data, error } = await client.auth.getUser();
        const profile = !error && data.user ? await client.from("profiles").select("role,display_name").eq("id", data.user.id).maybeSingle() : null;
        if (!disposed && ticket === generation) {
          setAdmin(!profile?.error && profile?.data?.role === "ADMIN");
          setAccountName(!error && data.user ? profile?.data?.display_name?.trim() || "Thành viên" : null);
        }
      } catch { if (!disposed && ticket === generation) { setAdmin(false); setAccountName(null); } }
    };
    const schedule = () => {
      const timer = setTimeout(() => { timers.delete(timer); void check(); }, 0);
      timers.add(timer);
    };
    schedule();
    const { data: { subscription } } = client.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") { generation++; setAdmin(false); setAccountName(null); }
      else if (event === "SIGNED_IN" || event === "USER_UPDATED") schedule();
    });
    return () => { disposed = true; generation++; timers.forEach(clearTimeout); subscription.unsubscribe(); };
  }, [authenticated]);

  const navLinks = [
    { href: "/", label: "Trang chủ", icon: House, active: pathname === "/" },
    {
      href: "/items",
      label: "Bảng tin",
      icon: Search,
      active: pathname === "/items" || (pathname.startsWith("/items/") && pathname !== "/items/new"),
    },
  ];

  const authNavLinks = [
    {
      href: "/dashboard",
      label: "Tổng quan",
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
    },
    {
      href: "/my-reports",
      label: "Báo cáo của tôi",
      icon: FileText,
      active: pathname.startsWith("/my-reports"),
    },
    {
      href: "/my-claims",
      label: "Yêu cầu & phản hồi",
      icon: HeartHandshake,
      active: pathname.startsWith("/my-claims") || pathname.startsWith("/claims"),
    },
    { href: "/incoming-claims", label: "Phản hồi gửi đến", icon: Inbox, active: pathname.startsWith("/incoming-claims") },
    ...(authenticated && admin ? [{ href: "/admin", label: "Quản trị", icon: ShieldCheck, active: pathname.startsWith("/admin") }] : []),
  ];

  const renderLink = (link: { href: string; label: string; active: boolean; icon: typeof Search }, mobile = false) => {
    const Icon = link.icon;
    return <Link key={link.href} href={link.href} className="nav-link" aria-current={link.active ? "page" : undefined} onClick={mobile ? () => setMobileMenuOpen(false) : undefined}><Icon aria-hidden="true" className="size-4 shrink-0" />{link.label}</Link>;
  };

  return (
    <header className="campus-header">
      <div className="header-width header-row">
        <CampusBrand />
        <nav aria-label="Điều hướng chính" className="desktop-nav">{navLinks.map(link => renderLink(link))}<Link className="nav-link" href="/#how-it-works">Cách sử dụng</Link></nav>
        <div className="desktop-account ml-auto items-center gap-2">
          <CampusSearch />
          <Button asChild size="sm"><Link href="/items/new"><Plus aria-hidden="true" />Đăng tin</Link></Button>
          {authenticated ? <><Button asChild variant="outline" size="sm"><Link href="/dashboard" className="max-w-36"><span className="truncate">{accountName || displayName || userEmail?.split("@")[0] || "Tài khoản"}</span></Link></Button><LogoutButton /></> : <><Button asChild variant="ghost" size="sm"><Link href="/login">Đăng nhập</Link></Button><Button asChild variant="outline" size="sm" className="desktop-register"><Link href="/register">Đăng ký</Link></Button></>}
        </div>
        <div className={authenticated ? "header-controls header-controls-member" : "header-controls"}>
          {authenticated && <ClaimActivityBell />}
          <ThemeToggle />
          <div className="mobile-header-actions">
            <Button asChild size="icon" className="header-quick-post"><Link href="/items/new" aria-label="Đăng tin mới"><Plus aria-hidden="true" /></Link></Button>
            <Button ref={menuButton} variant="outline" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu điều hướng"}>{mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</Button>
          </div>
        </div>
      </div>
      {authenticated && <div className="account-nav"><nav className="header-width account-nav-inner" aria-label="Không gian cá nhân">{authNavLinks.map(link => renderLink(link))}{accountName && <Link href="/dashboard" className="account-identity" aria-label={`Tài khoản đang đăng nhập: ${accountName}`}>{accountName}</Link>}</nav></div>}
      <div id="mobile-navigation" className="mobile-menu lg:hidden" hidden={!mobileMenuOpen}>
        <div className="header-width">
          <CampusSearch />
          <nav aria-label="Điều hướng di động" className="mt-2">
            {navLinks.map(link => renderLink(link, true))}
            {authenticated && renderLink({ href: "/items/new", label: "Đăng tin mới", icon: Plus, active: pathname === "/items/new" }, true)}
            <Link href="/#how-it-works" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Cách sử dụng</Link>
            {authenticated && <div className="mt-2 border-t border-border pt-2">{authNavLinks.map(link => renderLink(link, true))}</div>}
          </nav>
          <div className="mt-3 flex flex-wrap gap-3 border-t border-border pt-3">{authenticated ? <LogoutButton /> : <><Button asChild variant="outline" className="flex-1"><Link href="/login" onClick={() => setMobileMenuOpen(false)}>Đăng nhập</Link></Button><Button asChild className="flex-1"><Link href="/register" onClick={() => setMobileMenuOpen(false)}>Tạo tài khoản</Link></Button></>}</div>
        </div>
      </div>
    </header>
  );
}
