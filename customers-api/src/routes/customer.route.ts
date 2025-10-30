import { CustomerController } from '@/controllers/customer.controller';
import { CreateCustomerDto, FindCustomersDto } from '@/dtos/customer.dto';
import { Routes } from '@/interfaces/routes.interface';
import { ValidationMiddleware } from '@/middlewares/validation.middleware';
import { Router } from 'express';
import Container from 'typedi';

export class CustomerRoute implements Routes {
  public path = '/customers';
  public router = Router();
  public controller = Container.get(CustomerController);

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.post(
      `${this.path}/`,
      ValidationMiddleware(CreateCustomerDto),
      this.controller.createCustomer.bind(this.controller),
    );
    this.router.get(`${this.path}/:id`, this.controller.getCustomer.bind(this.controller));
    this.router.get(
      `${this.path}/`,
      ValidationMiddleware(FindCustomersDto, { source: 'query' }),
      this.controller.findCustomers.bind(this.controller),
    );
    this.router.delete(`${this.path}/:id`, this.controller.deleteCustomer.bind(this.controller));
    this.router.put(
      `${this.path}/:id`,
      ValidationMiddleware(CreateCustomerDto, { skipMissingProperties: true }),
      this.controller.updateCustomer.bind(this.controller),
    );
  }
}
