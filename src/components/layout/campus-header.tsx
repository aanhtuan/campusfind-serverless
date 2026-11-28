"use client";

import Link from "next/link";
import { accountCode } from "@/features/identity/actors";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Inbox,
  ShieldCheck,
  HeartHandshake,
  LayoutDashboard,
  Route,
  Menu,
  PlusCircle,
  Search,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { LogoutButton } from "@/features/auth/logout-button";

interface CampusHeaderProps {
  authenticated?: boolean;
  userEmail?: string | null;
  displayName?: string | null;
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
  const [identity, setIdentity] = useState<{ id: string; name: string } | null>(null);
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
          setIdentity(!error && data.user ? { id: data.user.id, name: profile?.data?.display_name?.trim() || "Thành viên" } : null);
        }
      } catch { if (!disposed && ticket === generation) { setAdmin(false); setIdentity(null); } }
    };
    const schedule = () => {
      const timer = setTimeout(() => { timers.delete(timer); void check(); }, 0);
      timers.add(timer);
    };
    schedule();
    const { data: { subscription } } = client.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") { generation++; setAdmin(false); setIdentity(null); }
      else if (event === "SIGNED_IN" || event === "USER_UPDATED") schedule();
    });
    return () => { disposed = true; generation++; timers.forEach(clearTimeout); subscription.unsubscribe(); };
  }, [authenticated]);

  const navLinks = [
    {
      href: "/items",
      label: "Bảng tin tìm đồ",
      enLabel: "Browse items",
      icon: Search,
      active: pathname === "/items" || (pathname.startsWith("/items/") && pathname !== "/items/new"),
    },
    {
      href: "/items/new",
      label: "Đăng tin báo",
      enLabel: "Report item",
      icon: PlusCircle,
      active: pathname === "/items/new",
      highlight: true,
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
      <div className="page-width header-row">
        <Link href="/" className="campus-brand" aria-label="Trang chủ CampusFind"><span className="brand-mark"><Route aria-hidden="true" className="size-5" /></span>CampusFind<span className="text-primary">.</span></Link>
        <nav aria-label="Điều hướng chính" className="desktop-nav">{navLinks.map(link => renderLink(link))}{!authenticated && <Link className="nav-link" href="/#how-it-works">Cách hoạt động</Link>}</nav>
        <div className="desktop-account ml-auto flex items-center gap-3">
          {authenticated ? <><Button asChild variant="ghost" size="sm"><Link href="/dashboard" className="max-w-48 truncate">{identity?.name || displayName || userEmail?.split("@")[0] || "Tài khoản"}</Link></Button><LogoutButton /></> : <><Button asChild variant="ghost" size="sm"><Link href="/login">Đăng nhập</Link></Button><Button asChild size="sm"><Link href="/register">Tạo tài khoản<PlusCircle aria-hidden="true" /></Link></Button></>}
        </div>
        <Button ref={menuButton} variant="outline" size="icon" className="ml-auto lg:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu điều hướng"}>{mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}</Button>
      </div>
      {authenticated && <div className="account-nav"><nav className="page-width account-nav-inner" aria-label="Không gian cá nhân">{authNavLinks.map(link => renderLink(link))}{identity && <Link href="/dashboard" className="ml-auto flex items-center py-2 text-xs text-muted-foreground" aria-label="Tài khoản đang đăng nhập">{identity.name} · {accountCode(identity.id)}</Link>}</nav></div>}
      {mobileMenuOpen && <div id="mobile-navigation" className="mobile-menu lg:hidden"><div className="page-width"><nav aria-label="Điều hướng di động">{navLinks.map(link => renderLink(link, true))}{!authenticated && <Link href="/#how-it-works" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Cách hoạt động</Link>}{authenticated && <div className="mt-3 border-t border-border pt-3">{authNavLinks.map(link => renderLink(link, true))}</div>}</nav><div className="mt-4 flex flex-wrap gap-3 border-t border-border pt-4">{authenticated ? <LogoutButton /> : <><Button asChild variant="outline" className="flex-1"><Link href="/login" onClick={() => setMobileMenuOpen(false)}>Đăng nhập</Link></Button><Button asChild className="flex-1"><Link href="/register" onClick={() => setMobileMenuOpen(false)}>Tạo tài khoản</Link></Button></>}</div></div></div>}
    </header>
  );
}
