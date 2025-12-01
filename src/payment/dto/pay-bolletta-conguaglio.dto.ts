import { IsNumber, IsPositive, IsString, Min } from 'class-validator';

export class PayBollettaConguaglioDto {
  @IsNumber()
  @IsPositive()
  cliente_user_id: number;

  @IsNumber()
  @IsPositive()
  @Min(0.01)
  bolletta_amount: number;

  @IsString()
  bolletta_id: string;
}
