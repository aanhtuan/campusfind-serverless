"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Backpack, CreditCard, Headphones, Image as ImageIcon, ImageOff, KeyRound, Package, Shirt, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/features/reports/storage";
import type { ItemPhoto } from "@/features/reports/types";
import { createPhotoAccess } from "./photo-access";
import { visiblePreviewPhotos } from "./services";

type PreviewState = {
  phase: "checking" | "anonymous" | "ready" | "error";
  userId: string | null;
  photos: ItemPhoto[];
};
const initialState: PreviewState = { phase: "checking", userId: null, photos: [] };
const PreviewContext = createContext<PreviewState>(initialState);

export function DiscoveryFeed({ itemIds, children }: { itemIds: string[]; children: ReactNode }) {
  const [view, setView] = useState<PreviewState>(initialState);
  const frame = useRef<HTMLDivElement>(null);
  const idsKey = itemIds.join(",");

  useEffect(() => {
    let client: ReturnType<typeof createClient>;
    const clear = (phase: PreviewState["phase"]) => {
      // Hide existing pixels synchronously, including during a page-cache or
      // identity transition; the state update then unmounts and revokes blobs.
      if (frame.current) frame.current.dataset.photoAccess = phase;
      setView({ phase, userId: null, photos: [] });
    };
    try { client = createClient(); } catch { clear("error"); return; }
    const access = createPhotoAccess({
      verify: async () => {
        const { data, error } = await client.auth.getUser();
        return error ? null : data.user?.id ?? null;
      },
      load: () => visiblePreviewPhotos(client, idsKey.split(",").filter(Boolean)),
      onPending: () => clear("checking"),
      onAnonymous: () => clear("anonymous"),
      onError: () => clear("error"),
      onReady: (userId, photos) => setView({ phase: "ready", userId, photos }),
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const suspend = () => { if (timer) clearTimeout(timer); access.suspend(); };
    const schedule = () => {
      suspend();
      if (document.visibilityState !== "hidden") timer = setTimeout(() => { void access.check(); }, 0);
    };
    const { data: { subscription } } = client.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") {
        if (timer) clearTimeout(timer);
        access.signOut();
      } else schedule();
    });
    const visibility = () => { if (document.visibilityState === "hidden") suspend(); else schedule(); };
    window.addEventListener("pageshow", schedule);
    window.addEventListener("focus", schedule);
    window.addEventListener("pagehide", suspend);
    document.addEventListener("visibilitychange", visibility);
    void access.check();
    return () => {
      if (timer) clearTimeout(timer);
      access.dispose();
      subscription.unsubscribe();
      window.removeEventListener("pageshow", schedule);
      window.removeEventListener("focus", schedule);
      window.removeEventListener("pagehide", suspend);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [idsKey]);

  useEffect(() => {
    if (frame.current) frame.current.dataset.photoAccess = view.phase;
  }, [view]);

  return <PreviewContext.Provider value={view}><div ref={frame} className="discovery-feed" data-photo-access={view.phase}>{children}</div></PreviewContext.Provider>;
}

function PrivateThumbnail({ photo, title }: { photo: ItemPhoto; title: string }) {
  const [source, setSource] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let objectUrl: string | null = null;
    const load = async () => {
      try {
        const { data, error } = await createClient().storage.from(PHOTO_BUCKET)
          .download(photo.storage_path, {}, { signal: controller.signal, cache: "no-store" });
        if (disposed) return;
        if (error || !data) { setFailed(true); return; }
        objectUrl = URL.createObjectURL(data);
        setSource(objectUrl);
      } catch { if (!disposed) setFailed(true); }
    };
    // Fetch only thumbnails near the viewport, with one fixed media slot per
    // card. Private blobs never enter Next's shared image optimizer or a URL cache.
    let observer: IntersectionObserver | undefined;
    if (frame.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer?.disconnect(); void load(); }
      }, { rootMargin: "160px" });
      observer.observe(frame.current);
    } else void load();
    return () => {
      disposed = true;
      observer?.disconnect();
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photo.storage_path]);

  return <div ref={frame} className="discovery-thumbnail">
    {source && !failed ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="discovery-thumb-image" src={source} alt={`Ảnh đính kèm: ${title}`} width={96} height={96} decoding="async" onError={() => setFailed(true)} />
    ) : <>{failed ? <ImageOff aria-hidden="true" /> : <ImageIcon aria-hidden="true" />}<span>{failed ? "Ảnh chưa tải được" : "Đang tải ảnh…"}</span></>}
  </div>;
}

export function DiscoveryThumbnail({ itemId, title, category }: { itemId: string; title: string; category: string }) {
  const view = useContext(PreviewContext);
  const photo = view.phase === "ready" ? view.photos.find(photo => photo.item_id === itemId) : undefined;
  if (photo) return <PrivateThumbnail key={`${view.userId}:${photo.id}`} photo={photo} title={title} />;
  const CategoryIcon = ({
    Electronics: Headphones, "Điện tử": Headphones, "Đồ điện tử": Headphones,
    Documents: CreditCard, Keys: KeyRound, "Chìa khóa": KeyRound,
    Bags: Backpack, Clothing: Shirt, Accessories: Wallet, "Phụ kiện": Wallet,
  } as Record<string, typeof Package>)[category] ?? Package;
  const label = view.phase === "ready" ? "Chưa có ảnh" : view.phase === "anonymous" ? "Ảnh cần đăng nhập" : view.phase === "error" ? "Ảnh chưa sẵn sàng" : "Ảnh món đồ";
  return <div className="discovery-thumbnail discovery-thumbnail-placeholder"><CategoryIcon aria-hidden="true" /><span>{label}</span></div>;
}
