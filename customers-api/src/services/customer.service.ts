import { CreateCustomerDto, FindCustomersDto } from '@/dtos/customer.dto';
import { BadRequestException, NotFoundException } from '@/exceptions/HttpException';
import { CustomerEntity } from '@/interfaces/customer.inferface';
import { CustomerRepository } from '@/repositories/customer.repository';
import { Service } from 'typedi';

@Service()
export class CustomerService {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async createCustomer(data: CreateCustomerDto): Promise<CustomerEntity> {
    const existingCustomer = await this.customerRepository.findByEmail(data.email);

    if (existingCustomer) {
      throw new BadRequestException(`Customer with email ${data.email} already exists`);
    }

    return await this.customerRepository.upsert(data);
  }

  async getCustomerById(id: number): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async findCustomers(dto: FindCustomersDto) {
    return await this.customerRepository.findAll(dto);
  }

  async deleteCustomer(id: number): Promise<void> {
    const customerExists = await this.customerRepository.existsById(id);
    if (!customerExists) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    await this.customerRepository.softDelete(id);
  }

  async updateCustomer(id: number, data: CreateCustomerDto): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    // Check for email uniqueness
    if (data.email && data.email !== customer.email) {
      const emailExists = await this.customerRepository.findByEmail(data.email);
      if (emailExists) {
        throw new BadRequestException(`Customer with email ${data.email} already exists`);
      }
    }

    return await this.customerRepository.update(id, data);
  }
}
