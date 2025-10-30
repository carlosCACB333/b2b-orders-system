import { prisma } from '@/config/database';
import { IdempotencyEntity, IdempotencyStatus } from '@/interfaces/idempotency.interface';
import { IdempotencyKey } from '@prisma/client';
import { Service } from 'typedi';

@Service()
export class IdempotencyRepository {
  /**
   * Busca una clave de idempotencia por su ID
   */
  async findByKey(key: string): Promise<IdempotencyEntity | null> {
    const record = await prisma.idempotencyKey.findUnique({
      where: { key },
    });

    if (!record) return null;

    return this.mapToEntity(record);
  }

  /**
   * Crea una nueva clave de idempotencia con estado PROCESSING
   */
  async create(key: string, targetType: string, expiresAt: Date): Promise<IdempotencyEntity> {
    const record = await prisma.idempotencyKey.create({
      data: {
        key,
        targetType,
        targetId: null,
        status: IdempotencyStatus.PROCESSING,
        expiresAt,
      },
    });

    return this.mapToEntity(record);
  }

  /**
   * Actualiza una clave de idempotencia como completada con respuesta cacheada
   */
  async markAsCompleted(
    key: string,
    targetId: number,
    responseBody: Record<string, unknown>,
  ): Promise<IdempotencyEntity> {
    const record = await prisma.idempotencyKey.update({
      where: { key },
      data: {
        targetId,
        status: IdempotencyStatus.COMPLETED,
        responseBody: responseBody as any,
      },
    });

    return this.mapToEntity(record);
  }

  /**
   * Actualiza una clave de idempotencia como fallida con el error
   */
  async markAsFailed(key: string, errorResponse: Record<string, unknown>): Promise<IdempotencyEntity> {
    const record = await prisma.idempotencyKey.update({
      where: { key },
      data: {
        status: IdempotencyStatus.FAILED,
        responseBody: errorResponse as any,
      },
    });

    return this.mapToEntity(record);
  }

  /**
   * Elimina claves de idempotencia expiradas
   */
  async deleteExpired(): Promise<number> {
    const result = await prisma.idempotencyKey.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });

    return result.count;
  }

  /**
   * Elimina una clave de idempotencia específica
   */
  async delete(key: string): Promise<void> {
    await prisma.idempotencyKey.delete({
      where: { key },
    });
  }

  /**
   * Mapea un registro de Prisma a una entidad de idempotencia
   */
  private mapToEntity(record: IdempotencyKey): IdempotencyEntity {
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
