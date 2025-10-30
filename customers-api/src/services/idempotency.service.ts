import { config } from '@/config';
import { prisma } from '@/config/database';
import { ConflictException, NotFoundException } from '@/exceptions/HttpException';
import { logger } from '@/utils/logger';
import { Prisma } from '@prisma/client';
import { Service } from 'typedi';

export enum IdempotencyStatus {
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface IdempotencyRecord {
  key: string;
  targetType: string;
  targetId: number | null;
  status: IdempotencyStatus;
  responseBody: Record<string, unknown> | null;
  createdAt: Date;
  expiresAt: Date;
}

export class IdempotencyKeyExistsError extends ConflictException {
  constructor(message: string) {
    super(message);
  }
}

export class IdempotencyKeyNotFoundError extends NotFoundException {
  constructor(message: string) {
    super(message);
  }
}

@Service()
export class IdempotencyService {
  private readonly idempotency = prisma.idempotencyKey;

  /**
   * Crea una nueva clave de idempotencia
   * @throws IdempotencyKeyExistsError si la clave ya existe
   */
  public async createKey(key: string, targetType: string): Promise<IdempotencyRecord> {
    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + config.idempotency.ttlHours);

      const record = await this.idempotency.create({
        data: {
          key,
          targetType,
          expiresAt,
          status: IdempotencyStatus.PROCESSING,
        },
      });

      return this.mapToRecord(record);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Violación de constraint único
        const existing = await this.getKey(key);
        if (existing) {
          throw new IdempotencyKeyExistsError(`Idempotency key '${key}' already exists`);
        }
      }
      logger.error('Error creating idempotency key:', error);
      throw error;
    }
  }

  /**
   * Obtiene una clave de idempotencia
   * @returns null si no existe o está expirada
   */
  public async getKey(key: string): Promise<IdempotencyRecord | null> {
    try {
      const record = await this.idempotency.findUnique({
        where: { key },
      });

      if (!record) {
        return null;
      }

      // Verificar si está expirada
      if (record.expiresAt < new Date()) {
        await this.deleteKey(key);
        return null;
      }

      return this.mapToRecord(record);
    } catch (error) {
      logger.error(`Error getting idempotency key '${key}':`, error);
      throw error;
    }
  }

  /**
   * Actualiza el estado de una clave de idempotencia
   * @throws IdempotencyKeyNotFoundError si la clave no existe
   */
  public async updateKey(
    key: string,
    data: {
      status: IdempotencyStatus;
      targetId?: number;
      responseBody?: Record<string, unknown>;
    },
  ): Promise<IdempotencyRecord> {
    try {
      const record = await this.idempotency.update({
        where: { key },
        data: {
          status: data.status,
          targetId: data.targetId,
          responseBody: data.responseBody ? (data.responseBody as Prisma.InputJsonValue) : Prisma.JsonNull,
        },
      });

      return this.mapToRecord(record);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new IdempotencyKeyNotFoundError(`Idempotency key '${key}' not found`);
      }
      logger.error(`Error updating idempotency key '${key}':`, error);
      throw error;
    }
  }

  /**
   * Marca una clave como completada
   */
  public async markAsCompleted(
    key: string,
    targetId: number,
    responseBody: Record<string, unknown>,
  ): Promise<IdempotencyRecord> {
    return this.updateKey(key, {
      status: IdempotencyStatus.COMPLETED,
      targetId,
      responseBody,
    });
  }

  /**
   * Marca una clave como fallida
   */
  public async markAsFailed(key: string, errorResponse: Record<string, unknown>): Promise<IdempotencyRecord> {
    return this.updateKey(key, {
      status: IdempotencyStatus.FAILED,
      responseBody: errorResponse,
    });
  }

  /**
   * Elimina una clave de idempotencia
   */
  public async deleteKey(key: string): Promise<void> {
    try {
      await this.idempotency.delete({
        where: { key },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        // Record no encontrado, no es un error crítico
        return;
      }
      logger.error(`Error deleting idempotency key '${key}':`, error);
      throw error;
    }
  }

  /**
   * Limpia claves expiradas
   * @returns Cantidad de claves eliminadas
   */
  public async cleanupExpired(): Promise<number> {
    try {
      const result = await this.idempotency.deleteMany({
        where: {
          expiresAt: {
            lt: new Date(),
          },
        },
      });

      if (result.count > 0) {
        logger.info(`🧹 Cleaned up ${result.count} expired idempotency keys`);
      }

      return result.count;
    } catch (error) {
      logger.error('Error cleaning up expired idempotency keys:', error);
      throw error;
    }
  }

  /**
   * Verifica si una operación puede proceder basándose en el estado de idempotencia
   * @returns objeto con información sobre si puede proceder y la respuesta existente si hay una
   */
  public async checkIdempotency(key: string): Promise<{
    canProceed: boolean;
    existingResponse?: Record<string, unknown>;
    status?: IdempotencyStatus;
  }> {
    const existing = await this.getKey(key);

    if (!existing) {
      return { canProceed: true };
    }

    switch (existing.status) {
      case IdempotencyStatus.COMPLETED:
        return {
          canProceed: false,
          existingResponse: existing.responseBody || undefined,
          status: existing.status,
        };
      case IdempotencyStatus.FAILED:
        return {
          canProceed: false,
          existingResponse: existing.responseBody || undefined,
          status: existing.status,
        };
      case IdempotencyStatus.PROCESSING:
        // La solicitud está en proceso, no permitir duplicados
        return {
          canProceed: false,
          status: existing.status,
        };
      default:
        return { canProceed: true };
    }
  }

  /**
   * Mapea un registro de Prisma a IdempotencyRecord
   */
  private mapToRecord(record: {
    key: string;
    targetType: string;
    targetId: number | null;
    status: string;
    responseBody: Prisma.JsonValue | null;
    createdAt: Date;
    expiresAt: Date;
  }): IdempotencyRecord {
    return {
      key: record.key,
      targetType: record.targetType,
      targetId: record.targetId,
      status: record.status as IdempotencyStatus,
      responseBody: record.responseBody as Record<string, unknown> | null,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    };
  }
}
