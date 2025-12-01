import {
  IsNumber,
  IsPositive,
  IsString,
  IsOptional,
  Min,
} from 'class-validator';

export class UseBcDTO {
  @IsPositive()
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsString()
  reason: string;

  @IsString()
  @IsOptional()
  reference_id?: string;
}
