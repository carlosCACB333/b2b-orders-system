import { CustomerEntity } from './customer.inferface';

export enum OrderStatus {
  CREATED = 'CREATED',
  CONFIRMED = 'CONFIRMED',
  CANCELED = 'CANCELED',
}

export interface OrderEntity {
  id: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  status: OrderStatus;
  totalCents: number;
  items: OrderItemEntity[];
  customer: CustomerEntity;
}

export interface OrderItemEntity {
  id: number;
  orderId: number;
  productId: number;
  qty: number;
  unitPriceCents: number;
  subtotalCents: number;
}
