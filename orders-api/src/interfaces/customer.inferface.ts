export interface CustomerEntity {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
