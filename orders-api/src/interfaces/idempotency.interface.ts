export enum IdempotencyStatus {
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface IdempotencyEntity {
  key: string;
  targetType: string;
  targetId: number | null;
  status: IdempotencyStatus;
  responseBody: Record<string, unknown> | null;
  createdAt: Date;
  expiresAt: Date;
}
