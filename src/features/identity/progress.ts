import type { ClaimWithItem, Handover } from "../workflow/types";
import { participants } from "../workflow/participants";

export function claimNextStep(claim: ClaimWithItem, viewerId: string) {
  if (claim.status === "REJECTED") return "Yêu cầu không được chấp thuận.";
  if (claim.status === "CANCELLED") return "Yêu cầu đã được hủy.";
  if (claim.status === "PENDING") {
    return viewerId === claim.items.reporter_id
      ? "Bạn cần xem và trả lời yêu cầu."
      : "Đang chờ người đăng tin trả lời.";
  }
  if (claim.items.status === "RESOLVED" || claim.items.status === "CLOSED") {
    return "Hai bên đã xác nhận trao nhận.";
  }
  const { lost, holderId, ownerId, verified } = participants(claim);
  if (!lost && !claim.owner_confirmed_at) {
    return viewerId === ownerId
      ? "Bạn cần xác nhận đây là đồ của mình để mở chat."
      : "Đang chờ người nhận xác nhận đúng món đồ để mở chat.";
  }
  if (lost && !verified) {
    if (!claim.owner_proof_submitted_at) {
      return viewerId === ownerId
        ? "Bạn cần gửi bằng chứng món đồ là của mình."
        : "Đang chờ người báo mất gửi bằng chứng.";
    }
    return viewerId === holderId
      ? "Bạn cần kiểm tra bằng chứng của người báo mất."
      : "Đang chờ người giữ đồ kiểm tra bằng chứng.";
  }
  return "Mở cuộc trò chuyện để hẹn gặp hoặc xem lịch đã hẹn.";
}

export function returnConfirmations(claim: ClaimWithItem, handover: Handover) {
  const { lost } = participants(claim);
  return {
    delivered: Boolean(lost ? handover.claimant_confirmed_at : handover.reporter_confirmed_at),
    received: Boolean(lost ? handover.reporter_confirmed_at : handover.claimant_confirmed_at),
  };
}
