import { IdempotencyStatus } from '@/interfaces/idempotency.interface';
import { IdempotencyRepository } from '@/repositories/idempotency.repository';
import { Service } from 'typedi';

interface IdempotencyCheckResult {
  canProceed: boolean;
  status?: IdempotencyStatus;
  existingResponse?: Record<string, unknown>;
  isExpired?: boolean;
}

@Service()
export class IdempotencyService {
  constructor(private readonly repository: IdempotencyRepository) {}

  /**
   * Verifica si una operación puede proceder basándose en la clave de idempotencia
   * @param key - La clave de idempotencia
   * @returns Resultado de la verificación
   */
  async checkIdempotency(key: string): Promise<IdempotencyCheckResult> {
    const existing = await this.repository.findByKey(key);

    // Si no existe, puede proceder
    if (!existing) {
      return { canProceed: true };
    }

    // Si está expirada, la eliminamos y permite proceder
    if (existing.expiresAt < new Date()) {
      await this.repository.delete(key);
      return { canProceed: true, isExpired: true };
    }

    // Si está en procesamiento, no puede proceder (evita duplicados)
    if (existing.status === IdempotencyStatus.PROCESSING) {
      return {
        canProceed: false,
        status: IdempotencyStatus.PROCESSING,
      };
    }

    // Si está completada o fallida, retorna la respuesta cacheada
    if (existing.status === IdempotencyStatus.COMPLETED || existing.status === IdempotencyStatus.FAILED) {
      return {
        canProceed: false,
        status: existing.status,
        existingResponse: existing.responseBody || undefined,
      };
    }

    // Caso por defecto, puede proceder
    return { canProceed: true };
  }

  /**
   * Crea una nueva clave de idempotencia con estado PROCESSING
   * @param key - La clave de idempotencia
   * @param targetType - Tipo de recurso (ej: 'order', 'product')
   * @param ttlHours - Tiempo de vida en horas (por defecto 24)
   */
  async createKey(key: string, targetType: string, ttlHours: number = 24): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + ttlHours);

    await this.repository.create(key, targetType, expiresAt);
  }

  /**
   * Marca una clave de idempotencia como completada con la respuesta cacheada
   * @param key - La clave de idempotencia
   * @param targetId - ID del recurso creado/actualizado
   * @param responseBody - Respuesta a cachear
   */
  async markAsCompleted(key: string, targetId: number, responseBody: Record<string, unknown>): Promise<void> {
    await this.repository.markAsCompleted(key, targetId, responseBody);
  }

  /**
   * Marca una clave de idempotencia como fallida con el error
   * @param key - La clave de idempotencia
   * @param errorResponse - Error a cachear
   */
  async markAsFailed(key: string, errorResponse: Record<string, unknown>): Promise<void> {
    await this.repository.markAsFailed(key, errorResponse);
  }

  /**
   * Limpia todas las claves de idempotencia expiradas
   * @returns Cantidad de claves eliminadas
   */
  async cleanupExpired(): Promise<number> {
    return await this.repository.deleteExpired();
  }

  /**
   * Wrapper para ejecutar una operación con idempotencia automática
   * @param key - La clave de idempotencia
   * @param targetType - Tipo de recurso
   * @param operation - Función que ejecuta la operación
   * @returns Resultado de la operación o respuesta cacheada
   */
  async executeWithIdempotency<T>(
    key: string,
    targetType: string,
    operation: () => Promise<{ id: number } & T>,
  ): Promise<T> {
    // Verificar si ya existe
    const check = await this.checkIdempotency(key);

    // Si no puede proceder, retornar respuesta existente
    if (!check.canProceed) {
      if (check.status === IdempotencyStatus.COMPLETED) {
        return check.existingResponse as T;
      }

      if (check.status === IdempotencyStatus.FAILED) {
        throw new Error((check.existingResponse as any)?.message || 'Operation previously failed');
      }

      // Si está en procesamiento
      throw new Error('Request is already being processed');
    }

    // Crear nueva clave con estado PROCESSING
    await this.createKey(key, targetType);

    try {
      // Ejecutar la operación
      const result = await operation();

      // Marcar como completada con la respuesta
      await this.markAsCompleted(key, result.id, result);

      return result;
    } catch (error) {
      // Marcar como fallida con el error
      const errorResponse = {
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      };
      await this.markAsFailed(key, errorResponse);

      // Re-lanzar el error
      throw error;
    }
  }
}
