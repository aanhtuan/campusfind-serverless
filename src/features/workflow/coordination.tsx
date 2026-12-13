"use client";

import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ContactRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCampusDateTime } from "@/lib/dates";
import { campusLocations, issueCategories } from "./services";
import { meetingPointLabels, issueLabels, issueStatusLabels } from "./labels";
import { useWorkflow, WorkflowButton } from "./controls";
import { actorText } from "@/features/identity/actors";
import { returnConfirmations } from "@/features/identity/progress";
import { participants } from "./participants";
import { ClaimChat } from "./claim-chat";
import type { ClaimWithItem, Contact, Handover, WorkflowIssue } from "./types";

const selectClass =
  "min-h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground shadow-2xs outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40";
const actionClass = "h-auto min-h-11 whitespace-normal px-3 py-2 text-sm leading-snug";

function formatCampusInput(timestamp: number): string {
  return new Date(timestamp + 7 * 3600000).toISOString().slice(0, 16);
}

export function Coordination({
  claim,
  userId,
  handover,
  contacts,
  issues,
  children,
}: {
  claim: ClaimWithItem;
  userId: string;
  handover: Handover | null;
  contacts: Contact[];
  issues: WorkflowIssue[];
  children?: ReactNode;
}) {
  const router = useRouter();
  const refreshSchedule = useCallback(() => router.refresh(), [router]);
  const proposeOp = useWorkflow();
  const contactOp = useWorkflow();
  const issueOp = useWorkflow();

  const [location, setLocation] = useState<string>(handover?.location ?? campusLocations[0]);
  const [time, setTime] = useState("");
  const [kind, setKind] = useState("EMAIL");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [category, setCategory] = useState<string>(issueCategories[0]);
  const [proposalError, setProposalError] = useState("");
  const [tool, setTool] = useState<"schedule" | "contact" | null>(null);
  const editing = tool === "schedule";
  const contactOpen = tool === "contact";

  const [minDateTime] = useState(() =>
    formatCampusInput(Date.now() + 60000)
  );
  const [maxDateTime] = useState(() =>
    formatCampusInput(Date.now() + 90 * 86400000)
  );

  const openIssue = issues.find((issue) => issue.status !== "RESOLVED");
  const { holderId } = participants(claim);
  const who = (id: string) => actorText(id, claim.actors, userId);
  const isHolder = userId === holderId;
  const isReporter = userId === claim.items.reporter_id;
  const myConfirmation = isReporter
    ? handover?.reporter_confirmed_at
    : handover?.claimant_confirmed_at;
  const anyConfirmation =
    handover?.reporter_confirmed_at || handover?.claimant_confirmed_at;
  const active = claim.items.status === "IN_PROGRESS";
  const awaitingMyReply = Boolean(handover && !handover.accepted_at &&
    !handover.change_requested && handover.proposed_by !== userId);
  const canPropose = active && !openIssue && !anyConfirmation && !handover?.accepted_at && !awaitingMyReply;
  const confirmations = handover?.accepted_at ? returnConfirmations(claim, handover) : null;
  const peer = who(isReporter ? claim.claimant_id : claim.items.reporter_id);
  const revision = handover?.revision ?? 0;
  const fields = { claim_id: claim.id, revision };

  function propose(event: FormEvent) {
    event.preventDefault();
    setProposalError("");

    const form = new FormData(event.currentTarget as HTMLFormElement);
    const timeValue = String(form.get("meeting_at") || time || "");
    const locationValue = String(form.get("location") || location || campusLocations[0]);

    if (!timeValue) {
      setProposalError("Vui lòng chọn ngày và giờ hẹn.");
      return;
    }

    const date = new Date(`${timeValue}:00+07:00`);
    if (!Number.isFinite(date.getTime())) {
      setProposalError("Vui lòng chọn ngày và giờ hẹn hợp lệ.");
      return;
    }

    const now = Date.now();
    if (date.getTime() <= now) {
      setProposalError("Vui lòng chọn thời gian hẹn ở tương lai (sau thời điểm hiện tại).");
      return;
    }

    if (date.getTime() > now + 90 * 86400000) {
      setProposalError("Thời gian hẹn không được vượt quá 90 ngày kể từ hiện tại.");
      return;
    }

    void proposeOp.run(
      {
        action: "propose_handover",
        data: {
          ...fields,
          location: locationValue,
          meeting_at: date.toISOString(),
        },
      },
      () => {
        setTime("");
        setTool(null);
      }
    );
  }

  const appointmentStatus = openIssue
    ? "Đang tạm dừng vì có sự cố"
    : active && handover?.change_requested
      ? "Cần đề xuất lịch mới"
      : handover?.accepted_at
        ? "Hai bên đã thống nhất"
        : handover
          ? handover.proposed_by === userId ? "Chờ người kia chấp thuận" : "Đang chờ bạn phản hồi"
          : "Chưa có lịch hẹn";

  return (
    <div className="space-y-4">
      <ClaimChat
        key={claim.id}
        claimId={claim.id}
        userId={userId}
        peer={peer}
        isHolder={isHolder}
        active={active}
        onScheduleUpdate={refreshSchedule}
        appointmentReply={handover && awaitingMyReply && active && !openIssue ? {
          revision: handover.revision,
          time: handover.meeting_at,
          location: handover.location,
          controls: (
            <div className="mt-2 flex flex-wrap gap-2">
              <WorkflowButton variant="default" className={actionClass}
                request={{ action: "accept_handover", data: fields }}>
                Chấp thuận lịch hẹn
              </WorkflowButton>
              <WorkflowButton variant="outline" className={actionClass}
                request={{ action: "request_change", data: fields }}>
                Yêu cầu đổi lịch
              </WorkflowButton>
            </div>
          ),
        } : undefined}
        tools={(canPropose || active || contacts.length > 0) && (
          <div className="border-t border-border px-3 py-2 sm:px-4">
            <div role="group" aria-label="Công cụ trao đổi" className="flex flex-wrap gap-2">
              {canPropose && (
                <Button type="button" variant={editing ? "secondary" : "outline"} className={actionClass}
                  aria-expanded={editing} aria-controls="handover-form"
                  onClick={() => {
                    if (!editing && handover) {
                      setLocation(handover.location);
                      setTime(handover.change_requested ? "" : formatCampusInput(Date.parse(handover.meeting_at)));
                    }
                    setTool(editing ? null : "schedule");
                    setProposalError("");
                  }}>
                  <CalendarPlus aria-hidden="true" />
                  {handover && !handover.change_requested ? "Sửa lịch hẹn" : "Gửi lịch hẹn"}
                </Button>
              )}
              {(active || contacts.length > 0) && (
                <Button type="button" variant={contactOpen ? "secondary" : "outline"} className={actionClass}
                  aria-expanded={contactOpen} aria-controls="handover-contacts"
                  onClick={() => {
                    setTool(contactOpen ? null : "contact");
                    if (!contactOpen) refreshSchedule();
                  }}>
                  <ContactRound aria-hidden="true" />
                  Liên hệ{contacts.length > 0 ? ` (${contacts.length})` : ""}
                </Button>
              )}
            </div>

            <div id="handover-form" hidden={!canPropose || !editing} className="mt-2 rounded-lg border border-border bg-muted/25 p-3">
              <form method="post" onSubmit={propose} className="grid gap-3">
                <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label htmlFor="handover-location" className="mb-1.5 block text-sm font-semibold">Điểm gặp trong trường</label>
                    <select id="handover-location" name="location" value={location}
                      onChange={(event) => setLocation(event.target.value)} disabled={proposeOp.disabled} className={selectClass}>
                      {campusLocations.map((value) => <option key={value} value={value}>{meetingPointLabels[value] ?? value}</option>)}
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="handover-time" className="mb-1.5 block text-sm font-semibold">Ngày, giờ hẹn (giờ Việt Nam)</label>
                    <Input id="handover-time" name="meeting_at" type="datetime-local" required
                      min={minDateTime} max={maxDateTime} value={time}
                      onChange={(event) => { setTime(event.target.value); setProposalError(""); }}
                      disabled={proposeOp.disabled} className="min-h-11 min-w-0" />
                  </div>
                </div>
                <Button type="submit" disabled={proposeOp.disabled} className={`justify-self-start ${actionClass}`}>
                  {proposeOp.busy && <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
                  Gửi đề xuất vào chat
                </Button>
                {proposalError && <p role="alert" className="mt-2 text-sm text-destructive">{proposalError}</p>}
              </form>
            </div>
            {proposeOp.message && <p role="status" className="mt-1 text-xs text-muted-foreground">{proposeOp.message}</p>}

            <section id="handover-contacts" aria-label="Liên hệ bàn giao" hidden={!contactOpen}
              className="mt-2 space-y-3 rounded-lg border border-border bg-muted/25 p-3">
              <p className="text-sm text-muted-foreground">
                Chỉ người trao đổi với bạn thấy liên hệ bạn chọn chia sẻ.
              </p>

              {contacts.length > 0 && (
                <ul className="divide-y divide-border border-y border-border">
                  {contacts.map((value) => (
                    <li key={value.user_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
                      <div className="min-w-0 wrap-anywhere">
                        <p className="text-xs text-muted-foreground">{who(value.user_id)} · {value.kind === "EMAIL" ? "Email" : "Điện thoại"}</p>
                        <p className="font-semibold">{value.value}</p>
                      </div>
                      {value.user_id === userId && (
                        <WorkflowButton variant="outline" className={actionClass}
                          request={{ action: "revoke_contact", data: { claim_id: claim.id } }}>
                          Thu hồi liên hệ đã chia sẻ
                        </WorkflowButton>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {active && (
                <form method="post" className="space-y-2" onSubmit={(event: FormEvent<HTMLFormElement>) => {
                  event.preventDefault();
                  void contactOp.run(
                    { action: "share_contact", data: { claim_id: claim.id, kind, value: contact, consent } },
                    () => { setContact(""); setConsent(false); }
                  );
                }}>
                  <div className="grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
                    <label htmlFor="contact-kind" className="min-w-0 text-sm font-semibold">
                      Loại liên hệ
                      <select id="contact-kind" className={`mt-1 ${selectClass}`} value={kind}
                        onChange={(event) => { setKind(event.target.value); setConsent(false); }} disabled={contactOp.disabled}>
                        <option value="EMAIL">Email</option>
                        <option value="PHONE">Điện thoại</option>
                      </select>
                    </label>
                    <label htmlFor="contact-value" className="min-w-0 text-sm font-semibold">
                      Liên hệ bạn muốn chia sẻ
                      <Input id="contact-value" className="mt-1" type={kind === "EMAIL" ? "email" : "tel"}
                        required maxLength={254} value={contact} autoComplete="off" disabled={contactOp.disabled}
                        onChange={(event) => { setContact(event.target.value); setConsent(false); }}
                        placeholder={kind === "EMAIL" ? "ban@vidu.vn" : "0901234567"} />
                    </label>
                  </div>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                    <input type="checkbox" required checked={consent} disabled={contactOp.disabled}
                      onChange={(event) => setConsent(event.target.checked)} className="size-4 shrink-0 accent-primary" />
                    Tôi đồng ý chia sẻ liên hệ này với người kia.
                  </label>
                  <Button type="submit" disabled={contactOp.disabled || !consent || !contact.trim()} className={actionClass}>
                    {contactOp.busy && <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
                    Đồng ý chia sẻ liên hệ
                  </Button>
                  {contactOp.message && <p role="status" className="text-sm text-muted-foreground">{contactOp.message}</p>}
                </form>
              )}
            </section>
          </div>
        )}
        schedule={
          <section aria-labelledby="handover-title" className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 id="handover-title" className="flex items-center gap-2 text-base font-semibold text-foreground">
                  <CalendarPlus aria-hidden="true" className="size-5 shrink-0 text-primary" />
                  Lịch hẹn bàn giao
                </h3>
                <p role="status" className="mt-1 text-sm text-muted-foreground">{appointmentStatus}</p>
              </div>
            </div>

            {!handover && !editing && !openIssue && active && (
              <p className="mt-2 text-sm leading-relaxed text-foreground">Gửi lịch hẹn để người kia chọn đồng ý hoặc đề nghị đổi lịch.</p>
            )}

            {handover && !handover.change_requested && (!awaitingMyReply || !active || openIssue) && (
              <dl className="mt-2 grid gap-2 rounded-lg border border-border bg-card p-2.5 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Clock aria-hidden="true" className="size-4 shrink-0 text-primary" /> Ngày và giờ (giờ Việt Nam)
                  </dt>
                  <dd className="mt-1 font-semibold leading-snug"><time dateTime={handover.meeting_at}>{formatCampusDateTime(handover.meeting_at)}</time></dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary" /> Điểm gặp
                  </dt>
                  <dd className="mt-1 font-semibold leading-snug">{meetingPointLabels[handover.location] ?? handover.location}</dd>
                </div>
              </dl>
            )}

            {confirmations && (
              <ul aria-label="Xác nhận giao và nhận đồ" aria-live="polite" className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                {[
                  { label: "Giao đồ", done: confirmations.delivered, mine: isHolder },
                  { label: "Nhận đồ", done: confirmations.received, mine: !isHolder },
                ].map(({ label, done, mine }) => (
                  <li key={label} className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 ${done
                    ? "border-success-border bg-success-light text-success" : "border-border bg-card text-foreground"}`}>
                    {done ? <CheckCircle2 aria-hidden="true" className="mt-1 size-4 shrink-0" />
                      : <Clock aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />}
                    <div>
                      <p className="font-semibold">{label}{mine && " (Bạn)"}</p>
                      <p className="text-sm">{done ? "Đã xác nhận" : "Chưa xác nhận"}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {active && openIssue && (
              <a href="#su-co-ban-giao" className="mt-2 inline-flex min-h-12 items-center text-sm font-semibold text-primary underline underline-offset-4">
                Xem sự cố bàn giao
              </a>
            )}

            {handover?.accepted_at && active && !openIssue && (
              <div className="mt-3">
                {!myConfirmation && (
                  <p className="mb-2 text-sm leading-relaxed text-foreground">
                    Bấm xác nhận sau khi bạn đã {isHolder ? "giao món đồ" : "nhận lại món đồ"}.
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  {!myConfirmation && (
                    <WorkflowButton variant="default" className={actionClass}
                      request={{ action: "confirm_return", data: fields }}>
                      {isHolder ? "Xác nhận đã giao đồ" : "Xác nhận đã nhận đồ"}
                    </WorkflowButton>
                  )}
                  {!anyConfirmation && (
                    <WorkflowButton variant="outline" className={actionClass}
                      request={{ action: "request_change", data: fields }}>
                      Yêu cầu đổi lịch
                    </WorkflowButton>
                  )}
                </div>
              </div>
            )}

            {myConfirmation && active && (
              <p className="mt-2 text-sm font-medium text-success">Đã ghi nhận xác nhận của bạn. Đang chờ người {isHolder ? "nhận" : "giao"} đồ xác nhận.</p>
            )}
          </section>
        }
      />

      {children}

      <div id="su-co-ban-giao" className="scroll-mt-24 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="border-b border-border/60 pb-4">
          <h2 className="text-base font-semibold text-foreground">
            Sự cố bàn giao
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Sự cố chưa xử lý sẽ tạm dừng thay đổi lịch và xác nhận hoàn tất. Quản trị viên có thể ghi nhận loại sự cố. Cần cả hai bên đồng ý để tiếp tục; kết quả duyệt và các xác nhận đã gửi vẫn được giữ nguyên.
          </p>
        </div>

        {issues.map((issue) => (
          <div
            key={issue.id}
            className="mt-5 rounded-2xl border border-danger-border bg-danger-light/60 p-5 text-xs sm:text-sm text-destructive space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-destructive">
                {issueLabels[issue.category] ?? issue.category}
              </span>
              <span className="rounded-full bg-card px-2.5 py-0.5 font-bold text-xs border border-danger-border">
                {issueStatusLabels[issue.status]}
              </span>
            </div>
            <p className="text-destructive/90">
              {who(claim.items.reporter_id)} đồng ý tiếp tục:{" "}
              {issue.reporter_resumed_at ? "Có" : "Chưa"} ·{" "}
              {who(claim.claimant_id)}:{" "}
              {issue.claimant_resumed_at ? "Có" : "Chưa"}
            </p>
            {active &&
              issue.status !== "RESOLVED" &&
              !(isReporter
                ? issue.reporter_resumed_at
                : issue.claimant_resumed_at) && (
                <div className="mt-3 pt-2">
                  <WorkflowButton
                    variant="outline"
                    request={{
                      action: "resume_issue",
                      data: { claim_id: claim.id, issue_id: issue.id },
                    }}
                  >
                    Đồng ý tiếp tục bàn giao
                  </WorkflowButton>
                </div>
              )}
          </div>
        ))}

        {active && !openIssue && (
          <form
            method="post"
            className="mt-6 space-y-4 rounded-2xl border border-border/80 bg-secondary/20 p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void issueOp.run({
                action: "open_issue",
                data: { claim_id: claim.id, category },
              });
            }}
          >
            <div>
              <label
                htmlFor="issue-category"
                className="mb-2 block text-xs sm:text-sm font-bold text-foreground"
              >
                Loại sự cố
              </label>
              <select
                id="issue-category"
                className={selectClass}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                disabled={issueOp.disabled}
              >
                {issueCategories.map((value) => (
                  <option key={value} value={value}>
                    {issueLabels[value] ?? value}
                  </option>
                ))}
              </select>
            </div>
            <Button
              disabled={issueOp.disabled}
              type="submit"
              variant="outline"
              className="text-destructive hover:bg-danger-light hover:border-danger-border"
            >
              {issueOp.busy && <Loader2 className="mr-1.5 size-4 animate-spin" />}
              Báo sự cố bàn giao
            </Button>

            {issueOp.message && (
              <p
                role="status"
                className="mt-3 flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-xs font-semibold text-primary"
              >
                <CheckCircle2 className="size-4 text-success shrink-0" />
                <span>{issueOp.message}</span>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
