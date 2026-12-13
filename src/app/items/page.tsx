import { loadActorLabels } from "@/features/identity/actors";
import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import DiscoveryLoading from "@/features/discovery/discovery-loading";
import { DiscoveryShell, SearchFilters, DiscoveryResults } from "@/features/discovery/discovery-ui";
import { parseDiscoveryFilters, type SearchParameters } from "@/features/discovery/validation";
import { listDiscovery } from "@/features/discovery/services";
import { discoveryContext } from "@/features/discovery/queries";
import { FeedSidebar } from "@/features/discovery/feed-sidebar";

export const dynamic = "force-dynamic";
async function DiscoveryListing({ searchParams }: { searchParams: Promise<SearchParameters> }) {
  const parsed = parseDiscoveryFilters(await searchParams);
  const { client, authenticated, userId } = await discoveryContext();
  const results = parsed.ok ? await listDiscovery(client, parsed.filters) : null;
  const labels = userId && results ? await loadActorLabels(client, results.items.map(item => item.id)) : undefined;
  return (
    <DiscoveryShell authenticated={authenticated} feed>
      <div className="discovery-heading"><div>
        <h1 className="page-title">
          Bảng tin đồ thất lạc
        </h1>
        <p className="mt-2.5 max-w-2xl text-base text-muted-foreground leading-relaxed">
          Tìm đồ bị mất hoặc xem tin nhặt được trong trường.
        </p>
      </div><Button asChild variant="outline"><Link href="/items/new"><Plus aria-hidden="true" />Đăng tin mới</Link></Button></div>
      <div className="feed-columns">
        <div className="discovery-layout">
          <SearchFilters filters={parsed.filters} />
          {results
            ? <DiscoveryResults filters={parsed.filters} {...results} labels={labels} viewerId={userId ?? undefined} />
            : <p role="alert" className="rounded-lg border border-destructive/30 bg-card p-5 text-destructive">Bộ lọc không hợp lệ. Hãy nhập từ khóa tối đa 120 ký tự và không dùng ký tự *.</p>}
        </div>
        <FeedSidebar />
      </div>
    </DiscoveryShell>
  );
}

export default function Page(props: { searchParams: Promise<SearchParameters> }) {
  return <Suspense fallback={<DiscoveryLoading />}><DiscoveryListing {...props} /></Suspense>;
}
