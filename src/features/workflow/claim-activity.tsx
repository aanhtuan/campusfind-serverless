"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { activityLabels, type ActivityRef } from "./activity-types";

const changedEvent = "campusfind:activity-read";
type UnreadEntry = ActivityRef & { updated_at: string };
type ActivityFeed = { entries: UnreadEntry[]; count: number };
const ActivityContext = createContext<ActivityFeed | null>(null);
const emptyFeed: ActivityFeed = { entries: [], count: 0 };

function useUnreadActivity(enabled: boolean) {
  const [feed, setFeed] = useState(emptyFeed);
  useEffect(() => {
    if (!enabled) return;
    const client = createClient();
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let busy = false;
    let blocked = false;
    let refreshAfter = false;
    async function refresh() {
      clearTimeout(timer);
      if (blocked || document.visibilityState !== "visible") return;
      if (busy) { refreshAfter = true; return; }
      busy = true;
      try {
        const { data, count, error } = await client.from("claim_activity")
          .select("claim_id,kind,updated_at", { count: "exact" }).eq("unread", true)
          .order("updated_at", { ascending: false })
          .limit(500).abortSignal(controller.signal).overrideTypes<UnreadEntry[], { merge: false }>();
        if (!blocked && !error) setFeed({ entries: data, count: count ?? data.length });
      } catch {
        // Keep the last known count while the connection is interrupted.
      } finally {
        busy = false;
        if (!blocked && document.visibilityState === "visible") {
          timer = setTimeout(() => void refresh(), refreshAfter ? 0 : 5000);
        }
        refreshAfter = false;
      }
    }
    const update = () => void refresh();
    document.addEventListener("visibilitychange", update);
    window.addEventListener(changedEvent, update);
    const { data: { subscription } } = client.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") {
        blocked = true;
        controller.abort();
        clearTimeout(timer);
        setFeed(emptyFeed);
      }
    });
    update();
    return () => {
      blocked = true;
      controller.abort();
      clearTimeout(timer);
      subscription.unsubscribe();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener(changedEvent, update);
    };
  }, [enabled]);
  return feed;
}

export function ClaimActivityProvider({ children }: { children: ReactNode }) {
  const feed = useUnreadActivity(true);
  return <ActivityContext.Provider value={feed}>{children}</ActivityContext.Provider>;
}

export function ClaimActivityBell() {
  const pathname = usePathname();
  const shared = useContext(ActivityContext);
  const standalone = useUnreadActivity(shared === null);
  const { count } = shared ?? standalone;
  const label = count ? `Thông báo, ${count} mục chưa xem` : "Thông báo";
  return (
    <>
      <Button asChild variant="outline" size="icon" className="relative">
        <Link href="/notifications" prefetch={false} aria-label={label}
          aria-current={pathname === "/notifications" ? "page" : undefined}>
          <Bell aria-hidden="true" />
          {count > 0 && (
            <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full border border-background bg-primary px-1 text-xs font-bold text-primary-foreground">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      </Button>
      <span role="status" aria-atomic="true" className="sr-only">{count ? label : ""}</span>
    </>
  );
}

export function ClaimActivityBadges({ claimId }: { claimId: string }) {
  const feed = useContext(ActivityContext);
  const entries = feed?.entries.filter((entry) => entry.claim_id === claimId);
  if (!entries?.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {entries.map(({ kind }) => (
        <span key={kind} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-semibold text-foreground">
          {activityLabels[kind]}
        </span>
      ))}
    </div>
  );
}

export function RefreshActivityInbox() {
  const feed = useContext(ActivityContext);
  const router = useRouter();
  const key = `${feed?.count ?? 0}:${feed?.entries[0]?.updated_at ?? ""}`;
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    router.refresh();
  }, [key, router]);
  return null;
}

export function useReadClaimActivity(claimId: string, request: boolean, chatThrough: number) {
  useEffect(() => {
    if (!request && chatThrough <= 0) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let busy = false;
    let done = false;
    async function markRead() {
      clearTimeout(timer);
      if (done || busy || controller.signal.aborted || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const { data, error } = await createClient().rpc("campusfind_read_claim_activity", {
          p_claim: claimId, p_request: request, p_chat_through: chatThrough,
        }).abortSignal(controller.signal);
        if (!error && !controller.signal.aborted) {
          done = true;
          if (data === true) window.dispatchEvent(new Event(changedEvent));
        }
      } catch {
        // Retry when the connection recovers.
      } finally {
        busy = false;
        if (!done && !controller.signal.aborted) timer = setTimeout(() => void markRead(), 5000);
      }
    }
    const update = () => void markRead();
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [claimId, chatThrough, request]);
}

export function ReadIncomingRequest({ claimId }: { claimId: string }) {
  useReadClaimActivity(claimId, true, 0);
  return null;
}
