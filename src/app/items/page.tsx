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

export const dynamic = "force-dynamic";
async function DiscoveryListing({ searchParams }: { searchParams: Promise<SearchParameters> }) {
  const parsed = parseDiscoveryFilters(await searchParams);
  if (!parsed.ok) return <DiscoveryShell><h1 className="mb-5 text-3xl font-semibold">Bảng tin đồ thất lạc</h1><SearchFilters filters={parsed.filters} /><p role="alert" className="rounded-lg border border-destructive/30 bg-white p-5 text-destructive">{parsed.error}</p></DiscoveryShell>;
  const { client, authenticated, userId } = await discoveryContext();
  const results = await listDiscovery(client, parsed.filters);
  const labels = userId ? await loadActorLabels(client, results.items.map(item => item.id)) : new Map();
  return (
    <DiscoveryShell authenticated={authenticated}>
      <div className="discovery-heading"><div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Bảng tin đồ thất lạc
        </h1>
        <p className="mt-2.5 max-w-2xl text-base text-muted-foreground leading-relaxed">
          Tìm đồ bị mất hoặc xem tin nhặt được trong trường.
        </p>
      </div><Button asChild variant="outline"><Link href="/items/new"><Plus aria-hidden="true" />Đăng tin mới</Link></Button></div>
      <div className="discovery-layout"><SearchFilters filters={parsed.filters} /><DiscoveryResults filters={parsed.filters} {...results} labels={labels} viewerId={userId ?? undefined} /></div>
    </DiscoveryShell>
  );
}

export default function Page(props: { searchParams: Promise<SearchParameters> }) {
  return <Suspense fallback={<DiscoveryLoading />}><DiscoveryListing {...props} /></Suspense>;
}
