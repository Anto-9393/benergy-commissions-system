import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommissionsModule } from './commissions/commissions.module';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './services/auth.services';
import { PaymentsController } from './payment/payments.controller';
import { PaymentsService } from './payment/payments.service';
import { PaymentsModule } from './payment/payments.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),

    CommissionsModule,
    PaymentsModule,
  ],
  controllers: [AppController, AuthController],
  providers: [AppService, AuthService],
  exports: [AppService, AuthService],
})
export class AppModule {}
