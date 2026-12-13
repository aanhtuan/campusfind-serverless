import { formatCampusDate } from "@/lib/dates";
import { ReportActors } from "@/features/identity/actor-summary";
import type { ActorLabels } from "@/features/identity/actors";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Filter,
  MapPin,
  PlusCircle,
  X,
  Search,
  ShieldAlert
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListPagination, UnavailableListPage } from "@/components/ui/list-pagination";
import { categories } from "@/features/reports/validation";
import { categoryLabel } from "@/features/reports/category-labels";
import { TypeBadge, StatusBadge } from "@/components/ui/badge";
import { CampusHeader } from "@/components/layout/campus-header";
import { CampusFooter } from "@/components/layout/campus-footer";
import { cn } from "@/lib/utils";
import { DISCOVERY_PAGE_SIZE, type DiscoveryItem, type DiscoverySummary } from "./services";
import { DISCOVERY_MAX_PAGE, discoveryUrl, type DiscoveryFilters } from "./validation";
import { DiscoveryFeed, DiscoveryThumbnail } from "./discovery-thumbnails";

export function DiscoveryShell({
  children,
  authenticated = false,
  feed = false,
}: {
  children: ReactNode;
  authenticated?: boolean;
  feed?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <CampusHeader authenticated={authenticated} />
      <main id="main-content" className={cn(feed ? "feed-width" : "page-width", "flex-1 py-8 sm:py-11")}>
        {children}
      </main>
      <CampusFooter />
    </div>
  );
}

export function SearchFilters({ filters }: { filters: DiscoveryFilters }) {
  const advancedCount = Number(Boolean(filters.category)) + Number(Boolean(filters.location));
  return (
    <form key={discoveryUrl(filters, filters.page)} action="/items" method="get" aria-label="Tìm kiếm và lọc đồ thất lạc" className="discovery-filters">
      <input type="hidden" name="type" value={filters.type} />
      <label htmlFor="discovery-query">Tìm theo tên món đồ</label>
      <div className="discovery-search-row">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input id="discovery-query" type="search" name="q" enterKeyHint="search" maxLength={120} defaultValue={filters.q} placeholder="Ví da, tai nghe, thẻ sinh viên…" className="pl-11" />
        </div>
        <Button type="submit"><Search aria-hidden="true" />Tìm kiếm</Button>
      </div>
      <details className="discovery-advanced" open={advancedCount > 0}>
        <summary><Filter aria-hidden="true" className="size-4" /><span>Lọc theo danh mục, khu vực{advancedCount > 0 ? ` (${advancedCount})` : ""}</span><ChevronRight aria-hidden="true" className="disclosure-chevron size-4" /></summary>
        <div className="filter-fields">
          <div><label htmlFor="discovery-category">Danh mục</label><select id="discovery-category" name="category" defaultValue={filters.category}><option value="">Tất cả danh mục</option>{filters.category && !categories.includes(filters.category) && <option value={filters.category}>{categoryLabel(filters.category)}</option>}{categories.map(category => <option key={category} value={category}>{categoryLabel(category)}</option>)}</select></div>
          <div><label htmlFor="discovery-location">Khu vực trong trường</label><Input id="discovery-location" name="location" type="search" maxLength={200} defaultValue={filters.location} placeholder="Thư viện, giảng đường…" /></div>
          <Button type="submit" variant="outline">Áp dụng bộ lọc</Button>
        </div>
      </details>
    </form>
  );
}

export function DiscoveryCard({
  item, labels, viewerId, showThumbnail = true,
}: {
  item: DiscoverySummary;
  labels?: ActorLabels;
  viewerId?: string;
  showThumbnail?: boolean;
}) {
  const isLost = item.type === "LOST";
  return (
    <article className="discovery-item">
      <div className="discovery-card-body">
        <div className="discovery-item-content">
          <div className="discovery-card-header">
            <TypeBadge type={item.type} showIcon={false} className="discovery-type" />
            <span className="discovery-category">{categoryLabel(item.category)}</span>
            <span className="discovery-card-date">{isLost ? "Mất ngày " : "Nhặt ngày "}<time dateTime={item.event_date}>{item.event_date.split("-").reverse().join("/")}</time></span>
          </div>
          <h3><Link href={`/items/${item.id}`}>{item.title}</Link></h3>
          <p className="discovery-item-location"><MapPin aria-hidden="true" /><span className="sr-only">Vị trí: </span>{item.location}</p>
        </div>
        {showThumbnail && <DiscoveryThumbnail itemId={item.id} title={item.title} category={item.category} />}
      </div>
      <div className="discovery-item-footer">
        <StatusBadge status={item.status} className="discovery-status" />
        <ReportActors item={item} labels={labels} viewerId={viewerId} compact />
        <Link href={`/items/${item.id}`} aria-label={`Xem chi tiết: ${item.title}`} className="discovery-item-link">Chi tiết<ArrowRight aria-hidden="true" className="size-4" /></Link>
      </div>
    </article>
  );
}

const typeTabs = [
  { value: "", label: "Tất cả tin" },
  { value: "LOST", label: "Đồ bị mất" },
  { value: "FOUND", label: "Đồ nhặt được" },
] as const;

export function DiscoveryTypeTabs({
  filters,
  counts,
  preview = false,
}: {
  filters: DiscoveryFilters;
  counts?: Partial<Record<DiscoveryFilters["type"], number | null>>;
  preview?: boolean;
}) {
  return (
    <nav aria-label="Lọc theo loại tin" className="discovery-type-tabs">
      {typeTabs.map(({ value, label }) => (
        <Link key={value} href={discoveryUrl({ ...filters, type: value })} aria-current={filters.type === value ? (preview ? true : "page") : undefined}>
          {label}{counts?.[value] != null && <span aria-hidden="true">{counts[value].toLocaleString("vi-VN")}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function DiscoveryResults({
  filters,
  items,
  total,
  labels,
  viewerId,
}: {
  labels?: Map<string, ActorLabels>;
  viewerId?: string;
  filters: DiscoveryFilters;
  items: DiscoverySummary[];
  total: number;
}) {
  const filtered = Boolean(
    filters.q || filters.type || filters.category || filters.location
  );

  return (
    <section aria-labelledby="results-heading">
      <DiscoveryTypeTabs filters={filters} />
      {filtered && <div className="discovery-active-filters" aria-label="Bộ lọc đang áp dụng">
        {filters.q && <Link href={discoveryUrl({ ...filters, q: "" })} aria-label={`Bỏ từ khóa: ${filters.q}`}>Từ khóa: {filters.q}<X aria-hidden="true" /></Link>}
        {filters.category && <Link href={discoveryUrl({ ...filters, category: "" })} aria-label={`Bỏ danh mục: ${categoryLabel(filters.category)}`}>{categoryLabel(filters.category)}<X aria-hidden="true" /></Link>}
        {filters.location && <Link href={discoveryUrl({ ...filters, location: "" })} aria-label={`Bỏ khu vực: ${filters.location}`}>{filters.location}<X aria-hidden="true" /></Link>}
        <Link href="/items" className="clear-filters">Xóa bộ lọc</Link>
      </div>}
      {/* Results header */}
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="results-heading" className="text-lg font-semibold tracking-tight text-foreground">
          {filtered ? "Kết quả tìm kiếm" : "Tin báo mới nhất"}
        </h2>
        {(filters.page === 1 || items.length > 0) && <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-primary font-semibold">
            {total.toLocaleString("vi-VN")} tin báo
          </span>
        </div>}
      </div>

      {/* Grid or Empty state */}
      {items.length ? (
        <DiscoveryFeed key={items.map(item => item.id).join(",")} itemIds={items.map(item => item.id)}>
          {items.map((item) => (
            <DiscoveryCard key={item.id} item={item} labels={labels?.get(`item:${item.id}`)} viewerId={viewerId} />
          ))}
        </DiscoveryFeed>
      ) : filters.page > 1 ? (
        <UnavailableListPage firstPage={discoveryUrl(filters)} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card px-6 py-16 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Search className="size-7" />
          </div>
          <h3 className="mt-5 text-base font-semibold text-foreground">
            {filtered
              ? "Không tìm thấy đồ vật phù hợp"
              : "Hiện chưa có tin báo nào"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
            {filtered
              ? "Hãy thử tìm với từ khóa ngắn hơn, chọn khu vực khác hoặc bấm xóa bộ lọc để xem tất cả."
              : "Các tin báo mất đồ hoặc nhặt được trong trường sẽ xuất hiện ngay tại đây khi có người đăng."}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {filtered && (
              <Button asChild variant="outline">
                <Link href="/items">Xóa bộ lọc &amp; xem tất cả</Link>
              </Button>
            )}
            <Button asChild>
              <Link href="/items/new" className="gap-2">
                <PlusCircle className="size-4" />
                <span>Đăng tin báo mới</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {items.length > 0 && <ListPagination page={filters.page} total={total} pageSize={DISCOVERY_PAGE_SIZE}
        maxPage={DISCOVERY_MAX_PAGE} label="Phân trang bảng tin" unit="tin báo"
        hrefFor={(page) => discoveryUrl(filters, page)} />}
    </section>
  );
}

export function DiscoveryDetails({ item }: { item: DiscoveryItem }) {
  const isLost = item.type === "LOST";

  return (
    <article className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
      {/* Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2">
          <TypeBadge type={item.type} />
          <StatusBadge status={item.status} />
        </div>
        <span className="text-xs text-muted-foreground">
          Mã tin: #{item.id.slice(0, 8)}
        </span>
      </div>

      {/* Title */}
      <h1 className="mt-4 page-title text-foreground">
        {item.title}
      </h1>

      {/* Meta Grid */}
      <dl className="mt-6 grid gap-4 rounded-2xl bg-secondary/40 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:p-6">
        <div>
          <dt className="text-xs font-semibold text-muted-foreground uppercase">Danh mục</dt>
          <dd className="mt-1 font-bold text-foreground break-words">{categoryLabel(item.category)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground uppercase">Khu vực trên campus</dt>
          <dd className="mt-1 font-bold text-foreground break-words">{item.location}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground uppercase">
            {isLost ? "Ngày làm mất" : "Ngày nhặt được"}
          </dt>
          <dd className="mt-1 font-bold text-foreground">
            <time dateTime={item.event_date}>{item.event_date}</time>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold text-muted-foreground uppercase">Ngày đăng tin</dt>
          <dd className="mt-1 font-bold text-foreground">
            <time dateTime={item.created_at}>{formatCampusDate(item.created_at)}</time>
          </dd>
        </div>
      </dl>

      {/* Description */}
      <div className="mt-6">
        <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">
          Mô tả chi tiết từ người đăng
        </h2>
        <div className="mt-2 rounded-2xl border border-border/70 bg-muted/30 p-4 sm:p-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90 [overflow-wrap:anywhere]">
            {item.description || "Người đăng không bổ sung thêm mô tả văn bản."}
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
        <ShieldAlert aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <div className="space-y-2 text-sm leading-relaxed">
          <p className="font-bold">Xác minh quyền sở hữu và nhận lại đồ an toàn</p>
          <p className="text-muted-foreground">{item.type === "LOST" ? "Nếu đang giữ món đồ có thể phù hợp, hãy gửi phản hồi riêng cho người báo mất. Khi phản hồi được chọn, chủ đồ gửi bằng chứng để bạn đối chiếu trước khi thống nhất bàn giao. Không trao đồ chỉ dựa vào mô tả công khai." : "Với tin nhặt được đang mở, bạn có thể gửi bằng chứng riêng cho người đăng để được xét duyệt. Sau khi người giữ đồ đối chiếu bằng chứng và bạn xác nhận đúng món đồ, hai bên có thể nhắn tin và hẹn gặp trong trường."} Không chia sẻ mật khẩu hoặc giấy tờ định danh trong bằng chứng.</p>
        </div>
      </div>
    </article>
  );
}
