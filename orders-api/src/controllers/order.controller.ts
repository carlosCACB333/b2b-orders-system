import { CreateOrderDto, FindOrdersDto } from '@/dtos/order.dto';
import { BadRequestException } from '@/exceptions/HttpException';
import { OrderService } from '@/services/order.service';
import { NextFunction, Request, Response } from 'express';
import { Service } from 'typedi';

@Service()
export class OrderController {
  constructor(private readonly orderService: OrderService) {}
  async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderData: CreateOrderDto = req.body;
      const correlationId = req.correlationId || '';
      const idempotencyKey = req.headers['x-idempotency-key'] as string | undefined;

      if (!idempotencyKey) {
        throw new BadRequestException('Idempotency key is required in the X-Idempotency-Key header');
      }

      const order = await this.orderService.createOrder(orderData, correlationId, idempotencyKey);

      res.status(201).json({
        success: true,
        data: order,
        message: 'Order created successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async findAllOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const params: FindOrdersDto = req.query;

      const { orders, nextCursor } = await this.orderService.findAllOrders(params);
      res.status(200).json({
        success: true,
        data: { orders, nextCursor },
        message: 'Orders retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async findOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = Number(req.params.id);
      const order = await this.orderService.findOrderById(orderId);

      res.status(200).json({
        success: true,
        data: order,
        message: 'Order retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async confirmOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = Number(req.params.id);
      const idempotencyKey = req.headers['x-idempotency-key'] as string | undefined;

      if (!idempotencyKey) {
        throw new BadRequestException('Idempotency key is required in the X-Idempotency-Key header');
      }

      const order = await this.orderService.confirmOrder(orderId, idempotencyKey);

      res.status(200).json({
        success: true,
        data: order,
        message: 'Order confirmed successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = Number(req.params.id);
      const order = await this.orderService.cancelOrder(orderId);

      res.status(200).json({
        success: true,
        data: order,
        message: 'Order cancelled successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
