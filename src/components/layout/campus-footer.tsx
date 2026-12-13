import Link from "next/link";
import { Route } from "lucide-react";

const footerGroups = [
  {
    title: "Tin báo",
    links: [
      { href: "/items", label: "Bảng tin tìm đồ" },
      { href: "/items/new", label: "Đăng tin mới" },
      { href: "/my-reports", label: "Tin báo của tôi" },
    ],
  },
  {
    title: "Tài khoản & hỗ trợ",
    links: [
      { href: "/dashboard", label: "Tổng quan" },
      { href: "/my-claims", label: "Yêu cầu & phản hồi" },
      { href: "/#how-it-works", label: "Hướng dẫn sử dụng" },
    ],
  },
];

export function CampusFooter() {
  return (
    <footer className="campus-footer">
      <div className="page-width footer-main">
        <div className="footer-identity">
          <Link href="/" className="campus-brand" aria-label="Trang chủ CampusFind">
            <span className="brand-mark"><Route aria-hidden="true" className="size-4" /></span>
            CampusFind
          </Link>
          <p>Tìm và trả đồ thất lạc trong trường.</p>
          <small>© {new Date().getFullYear()} CampusFind</small>
        </div>
        <nav className="footer-nav" aria-label="Điều hướng chân trang">
          {footerGroups.map(({ title, links }) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(({ href, label }) => (
                  <li key={href}><Link href={href}>{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
