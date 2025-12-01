import { PaymentsModule } from './../payment/payments.module';
import { Module } from '@nestjs/common';
import { CommissionsService } from './commissions.service';
import { CommissionsController } from './commissions.controller';
import { MockUsersProvider } from './data/mock-users.provider';
import { AppService } from 'src/app.service';
import { HttpModule } from '@nestjs/axios';
import { AuthService } from 'src/services/auth.services';

@Module({
  imports: [HttpModule.register({ timeout: 5000 }), PaymentsModule],

  providers: [CommissionsService, MockUsersProvider, AppService, AuthService],
  controllers: [CommissionsController],
  exports: [CommissionsService],
})
export class CommissionsModule {}
