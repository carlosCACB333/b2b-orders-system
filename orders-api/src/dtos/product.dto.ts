import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  public name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  public sku: string;

  @IsNotEmpty()
  public priceCents: number;

  @IsNotEmpty()
  public stock: number;
}
