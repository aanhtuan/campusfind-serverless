import Link from "next/link";
import { ArrowRight, BookOpen, FileText, PackageSearch, Plus, ShieldCheck } from "lucide-react";
import { discoveryUrl, emptyFilters } from "./validation";

const quickActions = [
  { title: "Đăng tin mới", description: "Báo mất hoặc nhặt được đồ", href: "/items/new", icon: Plus },
  { title: "Xem đồ nhặt được", description: "Tìm món đồ bạn đang cần", href: discoveryUrl({ ...emptyFilters, type: "FOUND" }), icon: PackageSearch },
  { title: "Tin báo của tôi", description: "Quản lý tin và theo dõi phản hồi", href: "/my-reports", icon: FileText },
  { title: "Hướng dẫn sử dụng", description: "Từ xác minh đến bàn giao", href: "/#how-it-works", icon: BookOpen },
];

export function FeedSidebar() {
  return (
    <aside className="feed-sidebar" aria-label="Công cụ bảng tin">
      <section className="feed-panel quick-actions" aria-labelledby="quick-actions-title">
        <h2 id="quick-actions-title" className="feed-label">Thao tác nhanh</h2>
        <ul>
          {quickActions.map(({ title, description, href, icon: Icon }) => (
            <li key={href}>
              <Link href={href}>
                <span className="quick-action-icon"><Icon aria-hidden="true" /></span>
                <span><strong>{title}</strong><small>{description}</small></span>
                <ArrowRight aria-hidden="true" className="quick-action-arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="feed-panel feed-safety" aria-labelledby="feed-safety-title">
        <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
        <div>
          <h2 id="feed-safety-title" className="text-sm font-semibold">Bàn giao an toàn</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Gửi bằng chứng sở hữu qua yêu cầu riêng và hẹn gặp ở nơi công cộng trong trường.</p>
        </div>
      </section>
    </aside>
  );
}
