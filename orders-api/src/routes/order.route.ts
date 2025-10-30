import { OrderController } from '@/controllers/order.controller';
import { CreateOrderDto, FindOrdersDto } from '@/dtos/order.dto';
import { Routes } from '@/interfaces/routes.interface';
import { ValidationMiddleware } from '@/middlewares/validation.middleware';
import { Router } from 'express';
import Container from 'typedi';

export class OrderRoute implements Routes {
  public path = '/orders';
  public router = Router();
  public controller = Container.get(OrderController);

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.post(
      `${this.path}/`,
      ValidationMiddleware(CreateOrderDto),
      this.controller.createOrder.bind(this.controller),
    );

    this.router.get(
      `${this.path}/`,
      ValidationMiddleware(FindOrdersDto, { source: 'query' }),
      this.controller.findAllOrders.bind(this.controller),
    );

    this.router.get(`${this.path}/:id`, this.controller.findOrderById.bind(this.controller));

    this.router.post(`${this.path}/:id/confirm`, this.controller.confirmOrder.bind(this.controller));

    this.router.post(`${this.path}/:id/cancel`, this.controller.cancelOrder.bind(this.controller));
  }
}
