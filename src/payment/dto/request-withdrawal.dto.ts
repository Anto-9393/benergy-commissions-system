import {
  IsNumber,
  IsPositive,
  IsString,
  IsOptional,
  Min,
} from 'class-validator';

export class RequestWithdrawalDto {
  @IsNumber()
  @IsPositive()
  @Min(150)
  amount: number;

  @IsString()
  @IsOptional()
  iban?: string;

  @IsString()
  @IsOptional()
  note?: string;
}
