import { prisma } from '@/config/database';
import { FindOrdersDto } from '@/dtos/order.dto';
import { BadRequestException } from '@/exceptions/HttpException';
import { OrderEntity, OrderItemEntity } from '@/interfaces/order.interface';
import { Customer, Order, OrderItem, OrderStatus } from '@prisma/client';
import { Service } from 'typedi';

@Service()
export class OrderRepository {
  /**
   * Mapea un order de Prisma a OrderEntity
   */
  private static toEntity(order: Order & { items?: OrderItem[]; customer: Customer }): OrderEntity {
    return {
      id: order.id,
      customer: {
        id: order.customer.id,
        name: order.customer.name,
        email: order.customer.email,
        phone: order.customer.phone,
        deletedAt: order.customer.deletedAt,
        createdAt: order.customer.createdAt,
        updatedAt: order.customer.updatedAt,
      },
      status: order.status as any,
      totalCents: order.totalCents,
      deletedAt: order.deletedAt,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items:
        order.items?.map((item) => ({
          id: item.id,
          orderId: item.orderId,
          productId: item.productId,
          qty: item.qty,
          unitPriceCents: item.unitPriceCents,
          subtotalCents: item.subtotalCents,
        })) || [],
    };
  }

  /**
   * Crea una orden con sus items y actualiza el stock de productos en una transacción
   * Los items ya deben venir validados y con los precios calculados
   */
  async createWithStockUpdate(
    customerId: number,
    totalCents: number,
    orderItems: Array<Omit<OrderItemEntity, 'id' | 'orderId'>>,
  ): Promise<OrderEntity> {
    return await prisma.$transaction(async (tx) => {
      // 1. Crear la orden con sus items
      const order = await tx.order.create({
        data: {
          customerId,
          totalCents,
          status: OrderStatus.CREATED,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: true,
          customer: true,
        },
      });

      // 2. Actualizar el stock de cada producto
      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.qty,
            },
          },
        });
      }

      return OrderRepository.toEntity(order);
    });
  }

  /**
   * Encuentra una orden por su ID
   */
  async findById(id: number): Promise<OrderEntity | null> {
    const order = await prisma.order.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        items: true,
        customer: true,
      },
    });

    return order ? OrderRepository.toEntity(order) : null;
  }

  /**
   * Encuentra todas las órdenes con paginación
   */
  async findAll(params: FindOrdersDto): Promise<{ orders: OrderEntity[]; nextCursor: number | null }> {
    const limit = params?.limit ? Number(params.limit) : 10;

    const orders = await prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(params.status && { status: params.status as OrderStatus }),
        ...(params.from && { createdAt: { gte: new Date(params.from) } }),
        ...(params.to && { createdAt: { lte: new Date(params.to) } }),
        ...(params.from && params.to && { createdAt: { gte: new Date(params.from), lte: new Date(params.to) } }),
      },
      cursor: params?.cursor ? { id: Number(params.cursor) } : undefined,
      skip: params?.cursor ? 1 : 0,
      take: limit,
      orderBy: { id: 'desc' },
      include: {
        items: true,
        customer: true,
      },
    });

    const nextCursor = orders.length === limit ? orders[orders.length - 1].id : null;

    return { orders: orders.map(OrderRepository.toEntity), nextCursor };
  }

  /**
   * Actualiza el estado de una orden
   */
  async updateStatus(id: number, status: OrderStatus): Promise<OrderEntity> {
    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        items: true,
        customer: true,
      },
    });

    return OrderRepository.toEntity(order);
  }

  /**
   * Cancela una orden y restaura el stock
   */
  async cancelWithStockRestore(id: number): Promise<OrderEntity> {
    return await prisma.$transaction(async (tx) => {
      // Obtener la orden con sus items
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) {
        throw new BadRequestException(`Order ${id} not found`);
      }

      if (order.status === OrderStatus.CANCELED) {
        throw new BadRequestException(`Order ${id} is already canceled`);
      }

      // Restaurar el stock de cada producto
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.qty,
            },
          },
        });
      }

      // Actualizar el estado de la orden
      const updatedOrder = await tx.order.update({
        where: { id },
        data: { status: OrderStatus.CANCELED },
        include: { items: true, customer: true },
      });

      return OrderRepository.toEntity(updatedOrder);
    });
  }
}
