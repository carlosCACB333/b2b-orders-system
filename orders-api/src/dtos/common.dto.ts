import { IsOptional, IsString } from 'class-validator';

export class SearchDto {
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
