import { CreateCustomerDto, FindCustomersDto } from '@/dtos/customer.dto';
import { CustomerService } from '@/services/customer.service';
import { NextFunction, Request, Response } from 'express';
import { Service } from 'typedi';

@Service()
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  async createCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerData: CreateCustomerDto = req.body;
      const customer = await this.customerService.createCustomer(customerData);

      res.status(201).json({
        success: true,
        data: customer,
        message: 'Customer created successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = parseInt(req.params.id);
      const customer = await this.customerService.getCustomerById(customerId);

      res.status(200).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  async findCustomers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: FindCustomersDto = req.query;
      const customers = await this.customerService.findCustomers(dto);

      res.status(200).json({
        success: true,
        data: customers,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = parseInt(req.params.id);
      await this.customerService.deleteCustomer(customerId);

      res.status(200).json({
        success: true,
        message: 'Customer deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = parseInt(req.params.id);
      const customerData: CreateCustomerDto = req.body;
      const updatedCustomer = await this.customerService.updateCustomer(customerId, customerData);

      res.status(200).json({
        success: true,
        data: updatedCustomer,
        message: 'Customer updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
