import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Backpack, Boxes, CreditCard, Handshake, Headphones,
  KeyRound, MapPin, PackageCheck, PackageSearch, Search, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CampusHeader, CampusSearch } from "@/components/layout/campus-header";
import { CampusFooter } from "@/components/layout/campus-footer";
import { DiscoveryCard, DiscoveryTypeTabs } from "@/features/discovery/discovery-ui";
import { FeedSidebar } from "@/features/discovery/feed-sidebar";
import { discoveryContext } from "@/features/discovery/queries";
import { countVisibleReports, listDiscovery } from "@/features/discovery/services";
import { discoveryUrl, emptyFilters } from "@/features/discovery/validation";

const categories = [
  { label: "Thẻ & giấy tờ", value: "Documents", icon: CreditCard },
  { label: "Đồ điện tử", value: "Electronics", icon: Headphones },
  { label: "Chìa khóa", value: "Keys", icon: KeyRound },
  { label: "Ba lô & túi", value: "Bags", icon: Backpack },
];

const steps = [
  { title: "Tìm hoặc đăng tin", text: "Tra cứu theo tên món đồ, danh mục hoặc khu vực. Đăng tin nếu chưa thấy món đồ phù hợp." },
  { title: "Xác minh riêng tư", text: "Đối chiếu các đặc điểm chỉ chủ đồ mới biết. Không gửi mật khẩu, mã OTP hoặc giấy tờ định danh." },
  { title: "Hẹn gặp và bàn giao", text: "Chọn điểm hẹn công cộng trong trường. Hai bên cùng xác nhận sau khi đã trao nhận đồ." },
];

const metricDetails = [
  { label: "Tin đang hiển thị", icon: Boxes, tone: "neutral" },
  { label: "Đang bàn giao", icon: Handshake, tone: "neutral" },
  { label: "Đồ nhặt được", icon: PackageCheck, tone: "found" },
  { label: "Đồ bị mất", icon: PackageSearch, tone: "lost" },
] as const;

async function loadHomepage() {
  const context = await discoveryContext().catch(() => null);
  if (!context) return { authenticated: false, recent: null, handover: null, found: null, lost: null };
  const { client, authenticated } = context;
  const [recent, handover, found, lost] = await Promise.all([
    listDiscovery(client, emptyFilters, 4).catch(() => null),
    countVisibleReports(client, "IN_PROGRESS").catch(() => null),
    countVisibleReports(client, "FOUND").catch(() => null),
    countVisibleReports(client, "LOST").catch(() => null),
  ]);
  return { authenticated, recent, handover, found, lost };
}

export default async function Home() {
  const { authenticated, recent, handover, found, lost } = await loadHomepage();
  const metrics = [recent?.total ?? null, handover, found, lost];

  return (
    <div className="flex min-h-screen flex-col">
      <CampusHeader authenticated={authenticated} />
      <main id="main-content" className="feed-width home-main flex-1">
        <div className="home-feature">
          <section className="feed-panel home-hero" aria-labelledby="hero-title">
            <p className="hero-kicker"><MapPin aria-hidden="true" /> Cộng đồng trong trường</p>
            <h1 id="hero-title">Tìm đồ thất lạc<br />trong trường.</h1>
            <p className="hero-description">Tra cứu tin báo mất và đồ nhặt được trong trường. Đăng tin để cộng đồng giúp bạn tìm lại đồ hoặc liên hệ đúng chủ nhân.</p>
            <div className="home-mobile-search"><CampusSearch label="Tìm theo tên món đồ" /></div>
            <div className="hero-actions">
              <Button asChild><Link href="/items">Tìm trên bảng tin<ArrowUpRight aria-hidden="true" /></Link></Button>
              <Button asChild variant="outline"><Link href="/items/new">Đăng tin báo</Link></Button>
            </div>
          </section>
          <section className="feed-panel home-overview" aria-labelledby="overview-title">
            <div className="overview-heading">
              <h2 id="overview-title" className="feed-label">Tổng quan bảng tin</h2>
              <Link href="/items" className="feed-text-link">Bảng tin<ArrowUpRight aria-hidden="true" /></Link>
            </div>
            <dl className="overview-grid">
              {metricDetails.map(({ label, icon: Icon, tone }, index) => (
                <div key={label} className="overview-metric" data-tone={tone}>
                  <dt><Icon aria-hidden="true" />{label}</dt>
                  <dd>{metrics[index] === null
                    ? <span aria-label="Chưa có số liệu">—</span>
                    : metrics[index]?.toLocaleString("vi-VN")}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="feed-columns home-feed">
          <section aria-labelledby="recent-heading" className="min-w-0">
            <div className="home-feed-heading">
              <h2 id="recent-heading">Tin báo mới nhất</h2>
              <Link href="/items" className="feed-text-link">Xem tất cả<ArrowRight aria-hidden="true" /></Link>
            </div>
            <DiscoveryTypeTabs filters={emptyFilters} counts={{ "": recent?.total, LOST: lost, FOUND: found }} preview />
            <nav className="home-categories" aria-label="Tìm theo danh mục">
              <span>Danh mục:</span>
              {categories.map(({ label, value, icon: Icon }) => (
                <Link key={value} href={discoveryUrl({ ...emptyFilters, category: value })}><Icon aria-hidden="true" />{label}</Link>
              ))}
            </nav>
            {recent?.items.length ? (
              <div className="discovery-feed">
                {recent.items.map(item => <DiscoveryCard key={item.id} item={item} showThumbnail={false} />)}
              </div>
            ) : (
              <div className="feed-panel home-feed-empty">
                <span className="quick-action-icon"><Search aria-hidden="true" /></span>
                <h3>{recent ? "Hiện chưa có tin báo nào" : "Chưa tải được tin báo"}</h3>
                <p>{recent ? "Các tin báo mất và nhặt được sẽ xuất hiện tại đây." : "Bạn có thể thử mở bảng tin để tải lại danh sách."}</p>
                {recent
                  ? <Button asChild variant="outline"><Link href="/items/new">Đăng tin đầu tiên<ArrowRight aria-hidden="true" /></Link></Button>
                  : <Button asChild variant="outline"><Link href="/items">Mở bảng tin<ArrowRight aria-hidden="true" /></Link></Button>}
              </div>
            )}
          </section>
          <FeedSidebar />
        </div>

        <section id="how-it-works" className="feed-panel home-guide" aria-labelledby="process-title">
          <div className="home-guide-heading">
            <ShieldCheck aria-hidden="true" className="size-5 text-success" />
            <h2 id="process-title">Cách sử dụng CampusFind</h2>
          </div>
          <ol>
            {steps.map(({ title, text }, index) => (
              <li key={title}>
                <span className="guide-number" aria-hidden="true">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <CampusFooter />
    </div>
  );
}
