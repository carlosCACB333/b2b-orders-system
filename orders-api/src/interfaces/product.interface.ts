export class ProductEntity {
  name: string;
  id: number;
  sku: string;
  priceCents: number;
  stock: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
