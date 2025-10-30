import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  public name: string;

  @IsEmail()
  public email: string;

  @IsOptional()
  @IsString()
  @MaxLength(15)
  public phone?: string;
}

export class FindCustomersDto {
  // search,cursor,limit

  @IsOptional()
  @IsString()
  public search?: string;

  @IsOptional()
  @IsString()
  public cursor?: string;

  @IsOptional()
  @IsString()
  public limit?: string;
}
