import { IsNumber, IsPositive, IsString, Min } from 'class-validator';

export class payBollettaDTO {
  @IsNumber()
  @IsPositive()
  @Min(0.01)
  bolletta_amount: number;

  @IsString()
  bolletta_id: string;
}
