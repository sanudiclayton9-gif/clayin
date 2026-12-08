export type TransactionStatus =
  | "created" | "awaiting_funds" | "funds_verified" | "payout_processing"
  | "completed" | "failed" | "expired" | "under_review"
  | "refund_pending" | "refunded";

const transitions: Record<TransactionStatus, TransactionStatus[]> = {
  created: ["awaiting_funds", "under_review", "failed", "expired"],
  awaiting_funds: ["funds_verified", "under_review", "failed", "expired"],
  funds_verified: ["payout_processing", "under_review", "refund_pending"],
  payout_processing: ["completed", "failed", "under_review", "refund_pending"],
  completed: [],
  failed: ["refund_pending", "under_review"],
  expired: [],
  under_review: ["awaiting_funds", "funds_verified", "payout_processing", "failed", "refund_pending"],
  refund_pending: ["refunded", "under_review"],
  refunded: []
};

export function canTransition(from: TransactionStatus, to: TransactionStatus) {
  return transitions[from]?.includes(to) ?? false;
}
