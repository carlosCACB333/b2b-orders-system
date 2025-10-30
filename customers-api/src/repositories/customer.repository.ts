import { prisma } from '@/config/database';
import { CreateCustomerDto, FindCustomersDto } from '@/dtos/customer.dto';
import { CustomerEntity } from '@/interfaces/customer.inferface';
import { Service } from 'typedi';

@Service()
export class CustomerRepository {
  /**
   * Create a new customer
   * If a customer with the same email exists (even if soft deleted), it will be restored and updated
   */
  async upsert(data: CreateCustomerDto): Promise<CustomerEntity> {
    return await prisma.customer.upsert({
      where: {
        email: data.email,
      },
      update: {
        name: data.name,
        phone: data.phone,
        deletedAt: null, // Restore if it was soft deleted
      },
      create: {
        name: data.name,
        email: data.email,
        phone: data.phone,
      },
    });
  }

  /**
   * Find a customer by ID (excluding soft deleted)
   */
  async findById(id: number): Promise<CustomerEntity | null> {
    return await prisma.customer.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  /**
   * Find a customer by email (excluding soft deleted)
   */
  async findByEmail(email: string): Promise<CustomerEntity | null> {
    return await prisma.customer.findFirst({
      where: {
        email,
        deletedAt: null,
      },
    });
  }

  /**
   * Find all customers (excluding soft deleted)
   */
  async findAll(params?: FindCustomersDto): Promise<{ customers: CustomerEntity[]; nextCursor: number | null }> {
    const limit = params?.limit ? Number(params.limit) : 10;

    const customers = await prisma.customer.findMany({
      where: {
        deletedAt: null,
        OR: params?.search
          ? [
              { name: { contains: params.search } },
              { email: { contains: params.search } },
              { phone: { contains: params.search } },
            ]
          : undefined,
      },
      cursor: params?.cursor ? { id: Number(params.cursor) } : undefined,
      skip: params?.cursor ? 1 : 0,
      take: limit,
      orderBy: { id: 'asc' },
    });

    const nextCursor = customers.length === limit ? customers[customers.length - 1].id : null;
    return { customers, nextCursor };
  }
  /**
   * Update a customer
   */
  async update(id: number, data: CreateCustomerDto): Promise<CustomerEntity> {
    return await prisma.customer.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete a customer
   */
  async softDelete(id: number): Promise<CustomerEntity> {
    return await prisma.customer.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Hard delete a customer (use with caution)
   */
  async hardDelete(id: number): Promise<CustomerEntity> {
    return await prisma.customer.delete({
      where: { id },
    });
  }

  /**
   * Count customers (excluding soft deleted)
   */
  async count(): Promise<number> {
    return await prisma.customer.count({
      where: {
        deletedAt: null,
      },
    });
  }

  /**
   * Check if customer exists by email (excluding soft deleted)
   */
  async existsByEmail(email: string): Promise<boolean> {
    const count = await prisma.customer.count({
      where: {
        email,
        deletedAt: null,
      },
    });
    return count > 0;
  }

  /**
   * Check if customer exists by ID (excluding soft deleted)
   */
  async existsById(id: number): Promise<boolean> {
    const count = await prisma.customer.count({
      where: {
        id,
        deletedAt: null,
      },
    });
    return count > 0;
  }
}
