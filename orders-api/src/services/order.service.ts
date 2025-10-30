import { CustomerClient } from '@/clients/customer.client';
import { CreateOrderDto, FindOrdersDto } from '@/dtos/order.dto';
import { BadRequestException, NotFoundException } from '@/exceptions/HttpException';
import { OrderEntity, OrderItemEntity, OrderStatus } from '@/interfaces/order.interface';
import { OrderRepository } from '@/repositories/order.repository';
import { ProductRepository } from '@/repositories/product.repository';
import { Service } from 'typedi';
import { IdempotencyService } from './idempotency.service';

@Service()
export class OrderService {
  constructor(
    private readonly customerClient: CustomerClient,
    private readonly orderRepository: OrderRepository,
    private readonly productRepository: ProductRepository,
    private readonly idempotency: IdempotencyService,
  ) {}

  /**
   * Crea una orden validando cliente, productos, stock y calculando totales
   */
  async createOrder(dto: CreateOrderDto, correlationId: string, idempotencyKey: string): Promise<OrderEntity> {
    const result = await this.idempotency.executeWithIdempotency<OrderEntity>(
      idempotencyKey,
      'order_creation',
      async () => {
        // 0. validar customer
        const customer = await this.customerClient.getCustomerById(dto.customerId, correlationId);
        if (!customer) {
          throw new NotFoundException(`customer ${dto.customerId} not found`);
        }

        // 1. Validar y obtener productos
        const productIds = dto.items.map((item) => item.productId);
        const products = await this.productRepository.findProductsByIds(productIds);

        // Validar que todos los productos existen
        if (products.length !== productIds.length) {
          const foundIds = products.map((p) => p.id);
          const missingIds = productIds.filter((id) => !foundIds.includes(id));
          throw new NotFoundException(`Products not found: ${missingIds.join(', ')}`);
        }

        // 2. Validar stock disponible y calcular totales
        const orderItemsData: Array<Omit<OrderItemEntity, 'id' | 'orderId'>> = dto.items.map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) {
            throw new NotFoundException(`Product ${item.productId} not found`);
          }

          if (product.stock < item.qty) {
            throw new BadRequestException(
              `Insufficient stock for product ${product.name} (SKU: ${product.sku}). Available: ${product.stock}, Requested: ${item.qty}`,
            );
          }

          const subtotalCents = product.priceCents * item.qty;
          return {
            productId: item.productId,
            qty: item.qty,
            unitPriceCents: product.priceCents,
            subtotalCents,
          };
        });

        const totalCents = orderItemsData.reduce((sum, item) => sum + item.subtotalCents, 0);

        // 3. Crear la orden en el repositorio (dentro de una transacción)
        const order = await this.orderRepository.createWithStockUpdate(dto.customerId, totalCents, orderItemsData);
        return order;
      },
    );

    return result;
  }

  async findOrderById(id: number): Promise<OrderEntity> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async findAllOrders(params: FindOrdersDto): Promise<{ orders: OrderEntity[]; nextCursor: number | null }> {
    const { orders, nextCursor } = await this.orderRepository.findAll(params);
    if (!orders || orders.length === 0) {
      throw new NotFoundException(`No orders found`);
    }
    return { orders, nextCursor };
  }

  async confirmOrder(id: number, idempotencyKey: string): Promise<OrderEntity> {
    const result = await this.idempotency.executeWithIdempotency<OrderEntity>(
      idempotencyKey,
      'order_confirmation',
      async () => {
        const order = await this.findOrderById(id);
        if (order.status !== OrderStatus.CREATED) {
          throw new BadRequestException(`Order with ID ${id} cannot be confirmed from status ${order.status}`);
        }

        const updatedOrder = await this.orderRepository.updateStatus(id, OrderStatus.CONFIRMED);
        return updatedOrder;
      },
    );

    return result;
  }

  async cancelOrder(id: number): Promise<OrderEntity> {
    const order = await this.findOrderById(id);
    if (order.status === OrderStatus.CANCELED) {
      throw new BadRequestException(`Order with ID ${id} cannot be cancelled from status ${order.status}`);
    }
    const updatedOrder = await this.orderRepository.cancelWithStockRestore(id);
    return updatedOrder;
  }
}
