import { CreateCustomerDto } from '@/dtos/customer.dto';
import { describe, expect, it } from 'vitest';

describe('CreateCustomerDto', () => {
  it('should have required properties', () => {
    const dto = new CreateCustomerDto();
    expect(dto).toHaveProperty('name');
    expect(dto).toHaveProperty('email');
    expect(dto).toHaveProperty('phone');
  });

  it('should accept valid data', () => {
    const dto = new CreateCustomerDto();

    const name = 'John Doe';
    const email = 'john.doe@example.com';
    const phone = '123-456-7890';

    dto.name = name;
    dto.email = email;
    dto.phone = phone;

    expect(dto.name).toBe(name);
    expect(dto.email).toBe(email);
    expect(dto.phone).toBe(phone);
  });
});
