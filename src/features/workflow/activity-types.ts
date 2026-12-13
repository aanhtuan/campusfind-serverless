export const activityLabels = {
  REQUEST: "Yêu cầu hoặc phản hồi mới",
  MESSAGE: "Tin nhắn mới",
  APPOINTMENT: "Cập nhật lịch hẹn",
} as const;

export type ActivityKind = keyof typeof activityLabels;
export type ActivityRef = { claim_id: string; kind: ActivityKind };

export function activityHref(activity: ActivityRef) {
  return `/claims/${activity.claim_id}${activity.kind === "REQUEST" ? "" : "#trao-doi"}`;
}
