import { config } from '@/config';
import { InternalServerErrorException } from '@/exceptions/HttpException';
import { CustomerEntity } from '@/interfaces/customer.inferface';
import { logger } from '@/utils/logger';
import { Service } from 'typedi';

@Service()
export class CustomerClient {
  private baseURL: string;
  private timeout: number;

  constructor() {
    this.baseURL = config.customerService.url;
    this.timeout = 5000;
  }

  private async fetchWithTimeout(url: string, options: RequestInit = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.customerService.token}`,
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      logger.error('Customer service error:', error);
      throw new InternalServerErrorException('Failed to communicate with customer service');
    }
  }

  async getCustomerById(customerId: number, correlationId: string): Promise<CustomerEntity | null> {
    const response = await this.fetchWithTimeout(`${this.baseURL}/internal/customers/${customerId}`, {
      headers: {
        'X-Correlation-Id': correlationId,
      },
    });
    const json = await response.json();
    if (json.success) {
      return json.data;
    }
    return null;
  }
}
