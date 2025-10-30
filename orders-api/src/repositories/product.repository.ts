import { prisma } from '@/config/database';
import { SearchDto } from '@/dtos/common.dto';
import { CreateProductDto } from '@/dtos/product.dto';
import { ProductEntity } from '@/interfaces/product.interface';
import { Product } from '@prisma/client';
import { Service } from 'typedi';

@Service()
export class ProductRepository {
  /**
   * Mapea un producto de Prisma a ProductEntity
   */
  private static toEntity(product: Product): ProductEntity {
    return {
      id: product.id,
      name: product.name,
      sku: product.sku,
      priceCents: product.priceCents,
      stock: product.stock,
      deletedAt: product.deletedAt,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  /**
   * Crea un nuevo producto
   */
  async upsert(data: CreateProductDto): Promise<ProductEntity> {
    const product = await prisma.product.upsert({
      where: {
        sku: data.sku,
      },
      update: {
        name: data.name,
        priceCents: data.priceCents,
        stock: data.stock,
        deletedAt: null, // Restaurar si fue eliminado lógicamente
      },
      create: {
        name: data.name,
        sku: data.sku,
        priceCents: data.priceCents,
        stock: data.stock,
      },
    });

    return ProductRepository.toEntity(product);
  }

  /**
   * Actualiza un producto existente
   */
  async update(id: number, data: Partial<CreateProductDto>): Promise<ProductEntity | null> {
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...data,
      },
    });

    return ProductRepository.toEntity(product);
  }

  /**
   * Encuentra un producto por su ID (excluyendo los eliminados lógicamente)
   */
  async findById(id: number): Promise<ProductEntity | null> {
    const product = await prisma.product.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });

    return product ? ProductRepository.toEntity(product) : null;
  }

  /**
   * Encuentra todos los productos (excluyendo los eliminados lógicamente)
   */
  async findAll(params: SearchDto): Promise<{ products: ProductEntity[]; nextCursor: number | null }> {
    const limit = params?.limit ? Number(params.limit) : 10;

    const products = await prisma.product.findMany({
      where: {
        deletedAt: null,
        OR: params?.search ? [{ name: { contains: params.search } }, { sku: { contains: params.search } }] : undefined,
      },
      cursor: params?.cursor ? { id: Number(params.cursor) } : undefined,
      skip: params?.cursor ? 1 : 0,
      take: limit,
      orderBy: { id: 'asc' },
    });

    const nextCursor = products.length === limit ? products[products.length - 1].id : null;

    return { products: products.map(ProductRepository.toEntity), nextCursor };
  }

  /**
   * Elimina lógicamente un producto
   */

  async softDelete(id: number): Promise<void> {
    await prisma.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async findBySku(sku: string): Promise<ProductEntity | null> {
    const product = await prisma.product.findFirst({
      where: {
        sku,
        deletedAt: null,
      },
    });

    return product ? ProductRepository.toEntity(product) : null;
  }

  async findProductsByIds(ids: number[]): Promise<ProductEntity[]> {
    const products = await prisma.product.findMany({
      where: {
        id: {
          in: ids,
        },
        deletedAt: null,
      },
    });

    return products.map(ProductRepository.toEntity);
  }
}
