import { SearchDto } from '@/dtos/common.dto';
import { CreateProductDto } from '@/dtos/product.dto';
import { ProductService } from '@/services/product.service';
import { NextFunction, Request, Response } from 'express';
import { Service } from 'typedi';

@Service()
export class ProductController {
  constructor(private readonly productService: ProductService) {}
  async createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productData: CreateProductDto = req.body;
      const product = await this.productService.createProduct(productData);

      res.status(201).json({
        success: true,
        data: product,
        message: 'Product created successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = parseInt(req.params.id);
      const product = await this.productService.getProductById(productId);

      res.status(200).json({
        success: true,
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  async findProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: SearchDto = req.query;
      const products = await this.productService.findProducts(dto);

      res.status(200).json({
        success: true,
        data: products,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = parseInt(req.params.id);
      const productData: Partial<CreateProductDto> = req.body;
      const product = await this.productService.updateProduct(productId, productData);

      res.status(200).json({
        success: true,
        data: product,
        message: 'Product updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = parseInt(req.params.id);
      await this.productService.deleteProduct(productId);

      res.status(200).json({
        success: true,
        message: 'Product deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
