import { CustomerController } from '@/controllers/customer.controller';
import { Routes } from '@/interfaces/routes.interface';
import { authenticateService } from '@/middlewares/auth.midleware';
import { Router } from 'express';
import Container from 'typedi';

export class InternalRoute implements Routes {
  public path = '/internal';
  public router = Router();
  public controller = Container.get(CustomerController);

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.get(
      `${this.path}/customers/:id`,
      authenticateService,
      this.controller.getCustomer.bind(this.controller),
    );
  }
}
