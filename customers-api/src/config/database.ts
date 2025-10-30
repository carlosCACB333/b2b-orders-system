import { logger } from '@/utils/logger';
import { PrismaClient } from '@prisma/client';

class Database {
  private static instance: PrismaClient;

  private constructor() {}

  public static getInstance(): PrismaClient {
    if (!Database.instance) {
      Database.instance = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
      });

      Database.instance
        .$connect()
        .then(() => logger.info('✅ Database connected'))
        .catch((error) => {
          logger.error('❌ Database connection failed:', error);
          process.exit(1);
        });
    }

    return Database.instance;
  }

  public static async disconnect(): Promise<void> {
    if (Database.instance) {
      await Database.instance.$disconnect();
      logger.info('🔌 Database disconnected');
    }
  }
}

export const prisma = Database.getInstance();
