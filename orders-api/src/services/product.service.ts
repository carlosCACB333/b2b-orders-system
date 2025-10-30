import { SearchDto } from '@/dtos/common.dto';
import { CreateProductDto } from '@/dtos/product.dto';
import { BadRequestException, NotFoundException } from '@/exceptions/HttpException';
import { ProductRepository } from '@/repositories/product.repository';
import { Service } from 'typedi';

@Service()
export class ProductService {
  constructor(private readonly productRepository: ProductRepository) {}

  async createProduct(data: CreateProductDto) {
    const existingProduct = await this.productRepository.findBySku(data.sku);
    if (existingProduct) {
      throw new BadRequestException(`Product with SKU ${data.sku} already exists`);
    }

    return this.productRepository.upsert(data);
  }
  async getProductById(id: number) {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return product;
  }

  async updateProduct(id: number, data: Partial<CreateProductDto>) {
    if (data.sku) {
      const skuExists = await this.productRepository.findBySku(data.sku);
      if (skuExists && skuExists.id !== id) {
        throw new BadRequestException(`Product with SKU ${data.sku} already exists`);
      }
    }

    const product = await this.productRepository.update(id, data);

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return product;
  }

  async findProducts(params: SearchDto) {
    return await this.productRepository.findAll(params);
  }

  async deleteProduct(id: number): Promise<void> {
    const productExists = await this.productRepository.findById(id);
    if (!productExists) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    await this.productRepository.softDelete(id);
  }
}
