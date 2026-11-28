import Link from "next/link";
import { Route } from "lucide-react";

export function CampusFooter() {
  return (
    <footer className="campus-footer">
      <div className="page-width footer-main">
        <div><Link href="/" className="campus-brand"><span className="brand-mark"><Route aria-hidden="true" className="size-5" /></span>CampusFind<span className="text-primary">.</span></Link><p>Tra cứu và đăng tin đồ thất lạc trong trường.<br />Xác minh thông tin và hẹn bàn giao giữa hai bên.</p></div>
        <div><h2>Tin báo</h2><ul><li><Link href="/items">Bảng tin tìm đồ</Link></li><li><Link href="/items/new">Đăng tin báo mới</Link></li><li><Link href="/my-reports">Tin báo của tôi</Link></li></ul></div>
        <div><h2>Tài khoản & hỗ trợ</h2><ul><li><Link href="/dashboard">Tổng quan tài khoản</Link></li><li><Link href="/my-claims">Yêu cầu & phản hồi</Link></li><li><Link href="/#how-it-works">Hướng dẫn sử dụng</Link></li></ul></div>
      </div>
      <div className="page-width footer-bottom"><p>© {new Date().getFullYear()} CampusFind</p><p>Tìm đồ thất lạc trong trường</p></div>
    </footer>
  );
}
