// src/auth/auth.controller.ts
import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  Param,
} from '@nestjs/common';
import { AuthService } from '../services/auth.services';
import { BinConversion } from 'src/utils/bin-conversion.util';

export class LoginDto {
  username: string;
  password: string;
  code2FA: string | null;
  pixelRatio: number;
  referralCode: string | null;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    const finalPassword = BinConversion.arrayBufferToBase58(
      BinConversion.stringToArrayBuffer(loginDto.password),
    );

    console.log('Password CONVERTITA:', finalPassword);
    console.log('Lunghezza originale:', loginDto.password.length);
    console.log('Lunghezza convertita:', finalPassword.length);
    return await this.authService.login(
      loginDto.username,
      finalPassword,
      loginDto.pixelRatio,
      loginDto.code2FA,
      loginDto.referralCode,
    );
  }
  @Get('referral-tree')
  @HttpCode(HttpStatus.OK)
  async getReferralTree() {
    return await this.authService.getReferralTree();
  }

  @Get('active-contracts/:userId')
  @HttpCode(HttpStatus.OK)
  async getActivationContracts(@Param('userId') userId: number) {
    return await this.authService.getActiveContracts(userId);
  }
}
