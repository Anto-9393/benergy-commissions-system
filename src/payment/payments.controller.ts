import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { RequestWithdrawalDto } from './dto/request-withdrawal.dto';
import { payBollettaDTO } from './dto/pay-bolletta.dto';
import {
  TransactionType,
  type ActivateConguaglio,
} from './interface/payment.interface';
import { PayBollettaConguaglioDto } from './dto/pay-bolletta-conguaglio.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentService: PaymentsService) {}

  @Get('balance')
  @HttpCode(HttpStatus.OK)
  async getBalance(@Query('userId') userId: string) {
    const userIdNum = parseInt(userId, 10);
    return this.paymentService.getBalance(userIdNum);
  }

  @Post('request-withdrawal')
  @HttpCode(HttpStatus.OK)
  async requestWithdrawal(
    @Query('userId') userId: string,
    @Body() dto: RequestWithdrawalDto,
  ) {
    const userIdNum = parseInt(userId, 10);
    return this.paymentService.requestWithdrawal(userIdNum, dto);
  }
  @Post('pay-bolletta')
  @HttpCode(HttpStatus.OK)
  async payBolletta(
    @Query('userId') userId: string,
    @Body() dto: payBollettaDTO,
  ) {
    const userIdNum = parseInt(userId, 10);
    return this.paymentService.payBolletta(userIdNum, dto);
  }

  //testiamo il conguaglio
  @Post('activate-conguaglio')
  @HttpCode(HttpStatus.OK)
  async activateConguaglio(@Body() dto: ActivateConguaglio) {
    return this.paymentService.ActivateConguaglioFamiliare(dto);
  }
  @Post('pay-bolletta-conguaglio')
  @HttpCode(HttpStatus.OK)
  async payBollettaConguaglio(@Body() dto: PayBollettaConguaglioDto) {
    return this.paymentService.payBollettaConguglio(dto);
  }
  @Get('conguaglio-status')
  @HttpCode(HttpStatus.OK)
  async getConguaglioStatus(@Query('clienteUserId') clienteUserId: string) {
    const clienteId = parseInt(clienteUserId, 10);
    return this.paymentService.verificaConguaglioStatus(clienteId);
  }
  @Post('credit')
  @HttpCode(HttpStatus.OK)
  async creditWallet(
    @Query('userId') userId: string,
    @Body() body: { amount: number; is_pending?: boolean },
  ) {
      const userIdNum = parseInt(userId, 10);
    return this.paymentService.creditWallet(
      userIdNum,
      body.amount,
      TransactionType.COMMISSION_EARNED,
      body.is_pending || false,
    );
  }
}
