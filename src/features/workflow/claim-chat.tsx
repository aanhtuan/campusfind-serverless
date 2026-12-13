"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, CalendarDays, ChevronUp, Clock, Loader2, LockKeyhole, MapPin, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCampusDateTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { meetingPointLabels } from "./labels";
import { useReadClaimActivity } from "./claim-activity";

const pageSize = 40;
const maxLength = 1000;
const messageFields = "id,sender_id,kind,body,meeting_at,location,appointment_revision,created_at";
const events = {
  PROPOSED: "Đã đề xuất lịch hẹn",
  ACCEPTED: "Hai bên đã thống nhất lịch hẹn",
  CHANGE_REQUESTED: "Đã yêu cầu đổi lịch hẹn",
  CONFIRMED: "Đã ghi nhận xác nhận bàn giao từ một bên",
  ISSUE_OPENED: "Đã tạm dừng hẹn lịch vì có sự cố",
  ISSUE_RESOLVED: "Hai bên đã đồng ý tiếp tục bàn giao",
} as const;

type Message = {
  id: number;
  sender_id: string | null;
  kind: "MESSAGE" | keyof typeof events;
  body: string | null;
  meeting_at: string | null;
  location: string | null;
  appointment_revision: number | null;
  created_at: string;
};

function AppointmentMessage({ time, location, children }: { time: string; location: string; children?: ReactNode }) {
  return (
    <article aria-label="Đề xuất lịch hẹn" className="mx-auto max-w-md rounded-lg border border-primary/30 bg-card p-3 text-sm">
      <p className="flex items-center gap-2 font-semibold text-foreground">
        <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-primary" /> Đã đề xuất lịch hẹn
      </p>
      <dl className="mt-1.5 space-y-1 leading-snug">
        <div className="flex items-start gap-2">
          <dt className="mt-0.5"><Clock aria-hidden="true" className="size-4 text-primary" /><span className="sr-only">Ngày và giờ</span></dt>
          <dd><time dateTime={time}>{formatCampusDateTime(time)}</time></dd>
        </div>
        <div className="flex items-start gap-2">
          <dt className="mt-0.5"><MapPin aria-hidden="true" className="size-4 text-primary" /><span className="sr-only">Điểm gặp</span></dt>
          <dd>{meetingPointLabels[location] ?? location}</dd>
        </div>
      </dl>
      {children}
    </article>
  );
}

function mergeMessages(previous: Message[], incoming: Message[]) {
  const byId = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

export function ClaimChat({
  claimId, userId, peer, isHolder, active, schedule, tools, appointmentReply, onScheduleUpdate,
}: {
  claimId: string;
  userId: string;
  peer: string;
  isHolder: boolean;
  active: boolean;
  schedule: ReactNode;
  tools?: ReactNode;
  appointmentReply?: { revision: number; time: string; location: string; controls: ReactNode };
  onScheduleUpdate: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [olderFailed, setOlderFailed] = useState(false);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const [awayFromLatest, setAwayFromLatest] = useState(false);
  const cursor = useRef<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const keepAtBottom = useRef(true);
  const prepend = useRef<{ height: number; top: number } | null>(null);
  const pending = useRef<{ id: string; body: string } | null>(null);
  const sendLock = useRef(false);
  const syncNow = useRef<() => void>(() => {});
  useReadClaimActivity(claimId, false, awayFromLatest ? 0 : messages.at(-1)?.id ?? 0);

  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    if (prepend.current) {
      node.scrollTop = node.scrollHeight - prepend.current.height + prepend.current.top;
      prepend.current = null;
    } else if (keepAtBottom.current) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();
    const client = createClient();

    async function sync() {
      if (stopped || busy) return;
      clearTimeout(timer);
      if (document.visibilityState === "hidden") return;
      busy = true;
      const since = cursor.current;
      let nextDelay = 4000;
      let retry = active;
      try {
        const query = client.from("claim_messages").select(messageFields).eq("claim_id", claimId);
        const { data, error } = await (since === null
          ? query.order("id", { ascending: false }).limit(pageSize + 1)
          : query.gt("id", since).order("id", { ascending: true }).limit(pageSize + 1)
        ).abortSignal(controller.signal).overrideTypes<Message[], { merge: false }>();
        if (stopped) return;
        if (error) throw error;
        const incoming = since === null ? data.slice(0, pageSize).reverse() : data;
        if (since === null) setHasOlder(data.length > pageSize);
        cursor.current = incoming.at(-1)?.id ?? since ?? 0;
        if (incoming.length) {
          setMessages((previous) => mergeMessages(previous, incoming));
          if (active && incoming.some((message) => message.kind !== "MESSAGE")) onScheduleUpdate();
        }
        if (since !== null && incoming.length > pageSize) nextDelay = 0;
        setReadFailed(false);
        setLoaded(true);
      } catch {
        if (!stopped) setReadFailed(true);
        nextDelay = 8000;
        retry = true;
      } finally {
        busy = false;
        if (!stopped && retry) timer = setTimeout(() => void sync(), nextDelay);
      }
    }

    const resume = () => void sync();
    syncNow.current = resume;
    document.addEventListener("visibilitychange", resume);
    resume();
    return () => {
      stopped = true;
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      syncNow.current = () => {};
    };
  }, [active, claimId, onScheduleUpdate]);

  async function loadOlder() {
    const before = messages[0]?.id;
    if (!before || loadingOlder) return;
    setOlderFailed(false);
    setLoadingOlder(true);
    try {
      const { data, error } = await createClient().from("claim_messages").select(messageFields)
        .eq("claim_id", claimId).lt("id", before).order("id", { ascending: false })
        .limit(pageSize + 1).overrideTypes<Message[], { merge: false }>();
      if (error) throw error;
      if (data.length && list.current) {
        prepend.current = { height: list.current.scrollHeight, top: list.current.scrollTop };
      }
      setHasOlder(data.length > pageSize);
      setMessages((previous) => mergeMessages(previous, data.slice(0, pageSize)));
    } catch {
      setOlderFailed(true);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!active || !body || body.length > maxLength || sendLock.current) return;
    sendLock.current = true;
    setSending(true);
    setSendError("");
    const requestId = pending.current?.body === body ? pending.current.id : crypto.randomUUID();
    pending.current = { id: requestId, body };
    try {
      const { data: id, error } = await createClient().rpc("campusfind_send_claim_message", {
        p_claim: claimId, p_request: requestId, p_body: body,
      });
      if (error?.code === "54000") {
        setSendError("Bạn gửi tin quá nhanh. Hãy chờ một chút rồi thử lại.");
        return;
      }
      if (error?.code === "42501") {
        setSendError("Tài khoản của bạn hiện không thể gửi tin trong cuộc trò chuyện này.");
        onScheduleUpdate();
        return;
      }
      if (error || typeof id !== "number") throw error ?? new Error("Missing message ID");
      pending.current = null;
      keepAtBottom.current = true;
      setAwayFromLatest(false);
      setDraft("");
      // Load the committed row, so both participants see the same server timestamp.
      syncNow.current();
    } catch {
      setSendError("Chưa xác nhận gửi tin. Nội dung vẫn còn để bạn thử lại.");
    } finally {
      setSending(false);
      sendLock.current = false;
    }
  }

  const inlineReply = appointmentReply && messages.some((message) =>
    message.appointment_revision === appointmentReply.revision
  );

  return (
    <section id="trao-doi" aria-labelledby="chat-title" className="scroll-mt-24 overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-3 py-2.5 sm:px-4">
        <div className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-foreground">
          <MessageCircle aria-hidden="true" className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="chat-title" className="text-base font-semibold text-foreground">Trao đổi bàn giao</h2>
          <p className="mt-0.5 text-xs font-semibold leading-snug text-foreground">{isHolder ? "Bạn là người giao đồ" : "Bạn là người nhận đồ"}</p>
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground [overflow-wrap:anywhere]">{isHolder ? "Người nhận:" : "Người giao:"} {peer}</p>
        </div>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          <LockKeyhole aria-hidden="true" className="size-3.5" /> Chỉ hai bên
        </span>
      </header>

      <div className="border-b border-border bg-secondary/25 px-3 py-2.5 sm:px-4">{schedule}</div>

      <div className="relative bg-muted/25">
        <div
          ref={list}
          role="log"
          aria-label="Lịch sử trò chuyện"
          tabIndex={0}
          className="min-h-32 max-h-[min(18rem,45dvh)] overflow-y-auto overscroll-contain px-3 py-2.5 outline-primary focus-visible:outline-2 sm:px-4"
          onScroll={(event) => {
            const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
            const atBottom = scrollHeight - scrollTop - clientHeight < 40;
            keepAtBottom.current = atBottom;
            setAwayFromLatest(!atBottom);
          }}
        >
          {hasOlder && (
            <div className="mb-3 flex justify-center">
              <Button type="button" variant="ghost" onClick={() => void loadOlder()} disabled={loadingOlder}>
                <ChevronUp aria-hidden="true" className="size-4" /> {loadingOlder ? "Đang tải…" : "Xem tin cũ hơn"}
              </Button>
            </div>
          )}
          {olderFailed && <p role="status" className="mb-2 text-center text-sm text-destructive">Chưa tải được tin cũ. Bạn có thể thử lại.</p>}
          {messages.length ? (
            <ol className="space-y-2">
              {messages.map((message) => {
                const mine = message.sender_id === userId;
                return message.kind === "MESSAGE" ? (
                  <li key={message.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                    <div className="max-w-[88%] sm:max-w-[74%]">
                      <p className={`mb-0.5 px-1 text-xs text-muted-foreground [overflow-wrap:anywhere] ${mine ? "text-right" : ""}`}>
                        {mine ? "Bạn" : peer} · <time dateTime={message.created_at}>{formatCampusDateTime(message.created_at)}</time>
                      </p>
                      <p className={`rounded-xl px-3 py-1.5 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] ${mine
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : "rounded-bl-sm border border-border bg-card text-foreground"}`}>{message.body}</p>
                    </div>
                  </li>
                ) : message.kind === "PROPOSED" && message.meeting_at && message.location ? (
                  <li key={message.id}>
                    <AppointmentMessage time={message.meeting_at} location={message.location}>
                      {appointmentReply && message.appointment_revision === appointmentReply.revision && appointmentReply.controls}
                    </AppointmentMessage>
                  </li>
                ) : (
                  <li key={message.id} className="mx-auto max-w-md rounded-lg border border-border bg-card px-2.5 py-1 text-center text-xs leading-relaxed text-muted-foreground">
                    <CalendarDays aria-hidden="true" className="mr-1 inline size-3.5 text-primary" />
                    <span className="font-semibold text-foreground">{events[message.kind]}</span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="mx-auto grid min-h-26 max-w-sm place-content-center justify-items-center gap-1.5 text-center text-sm text-muted-foreground">
              <MessageCircle aria-hidden="true" className="size-4 text-primary" />
              {loaded
                ? (active ? "Chưa có tin nhắn. Bạn có thể nhắn tin hoặc gửi lịch hẹn." : "Cuộc trò chuyện chưa có tin nhắn.")
                : (readFailed ? "Chưa tải được cuộc trò chuyện." : "Đang tải cuộc trò chuyện…")}
            </div>
          )}
        </div>
        {awayFromLatest && <Button type="button" variant="outline" className="absolute right-3 bottom-2" onClick={() => {
          keepAtBottom.current = true;
          if (list.current) list.current.scrollTop = list.current.scrollHeight;
          setAwayFromLatest(false);
        }}><ArrowDown aria-hidden="true" className="size-4" /> Tin mới nhất</Button>}
      </div>

      {appointmentReply && (loaded || readFailed) && !inlineReply && (
        <div className="border-t border-border bg-muted/25 px-3 py-2.5 sm:px-4">
          <AppointmentMessage time={appointmentReply.time} location={appointmentReply.location}>
            {appointmentReply.controls}
          </AppointmentMessage>
        </div>
      )}
      {readFailed && <p role="status" className="border-t border-border px-3 py-2 text-sm text-destructive sm:px-4">Đang thử kết nối lại. Tin mới có thể chưa hiển thị.</p>}
      {tools}
      {active ? (
        <form method="post" onSubmit={(event) => void send(event)} className="border-t border-border px-3 py-2.5 sm:px-4">
          <label htmlFor="handover-message" className="mb-1 block text-sm font-semibold text-foreground">Tin nhắn</label>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <textarea
              id="handover-message"
              className="min-h-11 w-full min-w-0 resize-y rounded-lg border border-input bg-background px-2.5 py-2 text-base leading-normal sm:text-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              rows={1}
              maxLength={maxLength}
              value={draft}
              readOnly={sending}
              placeholder="Nhập tin nhắn…"
              onChange={(event) => { setDraft(event.target.value); setSendError(""); }}
            />
            <Button type="submit" className="min-h-11 px-3 text-sm" disabled={!draft.trim() || sending}>
              {sending ? <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Send aria-hidden="true" className="size-4" />}
              {sending ? "Đang gửi…" : "Gửi tin"}
            </Button>
          </div>
          {sendError && <p role="alert" className="mt-2 text-sm text-destructive">{sendError}</p>}
        </form>
      ) : <p className="border-t border-border px-3 py-2.5 text-sm text-muted-foreground sm:px-4">Bàn giao đã kết thúc. Bạn vẫn có thể xem lại lịch sử.</p>}
    </section>
  );
}
