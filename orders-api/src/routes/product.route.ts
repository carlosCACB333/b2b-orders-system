import { ProductController } from '@/controllers/product.controller';
import { SearchDto } from '@/dtos/common.dto';
import { CreateProductDto } from '@/dtos/product.dto';
import { Routes } from '@/interfaces/routes.interface';
import { ValidationMiddleware } from '@/middlewares/validation.middleware';
import { Router } from 'express';
import Container from 'typedi';

export class ProductRoute implements Routes {
  public path = '/products';
  public router = Router();
  public controller = Container.get(ProductController);

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.post(
      `${this.path}/`,
      ValidationMiddleware(CreateProductDto),
      this.controller.createProduct.bind(this.controller),
    );
    this.router.get(`${this.path}/:id`, this.controller.getProduct.bind(this.controller));
    this.router.get(
      `${this.path}/`,
      ValidationMiddleware(SearchDto, { source: 'query' }),
      this.controller.findProducts.bind(this.controller),
    );
    this.router.delete(`${this.path}/:id`, this.controller.deleteProduct.bind(this.controller));
    this.router.put(
      `${this.path}/:id`,
      ValidationMiddleware(CreateProductDto, { skipMissingProperties: true }),
      this.controller.updateProduct.bind(this.controller),
    );
  }
}
