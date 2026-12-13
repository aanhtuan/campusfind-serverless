export const violationReasons = {
  SPAM: "Tin rác hoặc lừa đảo",
  INAPPROPRIATE: "Nội dung không phù hợp",
  PERSONAL_DATA: "Lộ thông tin cá nhân",
  OTHER: "Lý do khác",
} as const;

export const violationStatuses = {
  PENDING: "Chờ xử lý",
  DISMISSED: "Đã bỏ qua",
  ACTIONED: "Đã ẩn bài",
} as const;

export type ActionResult = { message: string; ok?: boolean };
export type Violation = {
  id: string; item_id: string; reason: keyof typeof violationReasons; note: string | null;
  status: keyof typeof violationStatuses; created_at: string; decided_at: string | null;
};
