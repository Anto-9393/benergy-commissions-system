import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { CommissionsService } from './commissions.service';
import type {
  Referral,
  ReferralTreeData,
} from '../interfaces/referral.interfaces';
import type { UserQualification } from '../interfaces/qualification.interface';
import { AppService } from 'src/app.service';
import { BinConversion } from 'src/utils/bin-conversion.util';
import { AuthService } from 'src/services/auth.services';
import { arch } from 'os';
import { ActiveContractResponse } from 'src/interfaces/contract.interfaces';
import { PaymentsService } from 'src/payment/payments.service';
import { TransactionType } from 'src/payment/interface/payment.interface';

export class CalculateCommissionsDto {
  username: string;
  password: string;
}

export class CalculateWithDataDto {
  nodes: any[];
  directCount: number;
  currentMonths?: number;
}

@Controller('commissions')
export class CommissionsController {
  constructor(
    private commissionService: CommissionsService,
    private readonly appService: AppService,
    private readonly authService: AuthService,
    private readonly paymentService: PaymentsService,
  ) {}

  @Post('activation')
  @HttpCode(HttpStatus.OK)
  async calculateActivation(@Body() dto: CalculateCommissionsDto) {
    const finalPassword = BinConversion.arrayBufferToBase58(
      BinConversion.stringToArrayBuffer(dto.password),
    );

    await this.authService.login(dto.username, finalPassword, 1, null, null);
    const tree = await this.authService.getReferralTree();
    console.log('tree', tree);
    const rootUser = tree.nodes[0].cod_u;
    const contractsRoot = await this.authService.getActiveContracts(rootUser);

    const usersWithContracts: number[] = [];
    const nodesContractInfo: Map<number, ActiveContractResponse> = new Map();
    for (const node of tree.nodes) {
      try {
        const nodeContracts = await this.authService.getActiveContracts(
          node.cod_u,
        );
        if (nodeContracts.totalContracts > 0) {
          usersWithContracts.push(node.cod_u);
          nodesContractInfo.set(node.cod_u, nodeContracts);
        }
      } catch (error) {
        console.log(`Errore per ${node.cod_u}, assumo nessun contratto`);
      }
    }

    console.log(`Utenti con contratti:`, usersWithContracts);
    const activationBonus =
      this.commissionService.calculateActivationBonusFromNodes(
        tree.nodes,
        contractsRoot.totalContracts,
        contractsRoot.offerType,
        contractsRoot.domesticContracts,
        contractsRoot.businessContracts,
        usersWithContracts,
        nodesContractInfo,
      );

    //Accreditiamo
    const grandTotal = activationBonus.grandTotal ?? 0;
    const totalAvailable = grandTotal - activationBonus.totalPending;
    console.log(`Accredito wallet user ${rootUser}:`);
    console.log(`Available: €${totalAvailable}`);
    console.log(`Pending: €${activationBonus.totalPending}`);

    if (totalAvailable > 0) {
      await this.paymentService.creditWallet(
        rootUser,
        totalAvailable,
        TransactionType.COMMISSION_EARNED,
        false,
      );
      console.log(`Accreditati €${totalAvailable} AVAILABLE`);
    }

    if (activationBonus.totalPending > 0) {
      await this.paymentService.creditWallet(
        rootUser,
        activationBonus.totalPending,
        TransactionType.COMMISSION_EARNED,
        true,
      );
      console.log(`Accreditati €${activationBonus.totalPending} PENDING`);
    }

    return {
      success: true,
      directCount: contractsRoot.totalContracts,
      activation: activationBonus,
      usersWithContracts,
      wallet_update: {
        available_crdited: totalAvailable,
        pending_created: activationBonus.totalPending,
        total_credited: activationBonus.grandTotal,
      },
    };
  }
  @Post('continuity')
  @HttpCode(HttpStatus.OK)
  async calculateContinuityBonus(@Body() dto: CalculateCommissionsDto) {
    const finalPassword = BinConversion.arrayBufferToBase58(
      BinConversion.stringToArrayBuffer(dto.password),
    );

    await this.authService.login(dto.username, finalPassword, 1, null, null);
    const tree = await this.authService.getReferralTree();
    console.log('tree', tree);
    const rootUser = tree.nodes[0].cod_u;
    const contractsRoot = await this.authService.getActiveContracts(rootUser);

    const usersWithContracts: number[] = [];
    const nodesContractInfo: Map<number, ActiveContractResponse> = new Map();

    for (const node of tree.nodes) {
      try {
        const nodeContracts = await this.authService.getActiveContracts(
          node.cod_u,
        );
        if (nodeContracts.totalContracts > 0) {
          usersWithContracts.push(node.cod_u);
          nodesContractInfo.set(node.cod_u, nodeContracts);
        }
      } catch (error) {
        console.log(`Errore per ${node.cod_u},  nessun contratto`);
      }
    }

    const continuityBonus = this.commissionService.calculateBonus(
      tree.nodes,
      contractsRoot.totalContracts,
      contractsRoot.offerType,
      contractsRoot.domesticContracts,
      contractsRoot.businessContracts,
      usersWithContracts,
      nodesContractInfo,
      1,
    );

    const totalAvailable =
      continuityBonus.monthlyTotal - (continuityBonus.totalPending || 0);

    if (totalAvailable > 0) {
      await this.paymentService.creditWallet(
        rootUser,
        totalAvailable,
        TransactionType.COMMISSION_EARNED,
        false,
      );
      console.log(`Accreditati €${totalAvailable} AVAILABLE`);
    }

    if (continuityBonus.totalPending > 0) {
      await this.paymentService.creditWallet(
        rootUser,
        continuityBonus.totalPending,
        TransactionType.COMMISSION_EARNED,
        true,
      );
    }

    return {
      success: true,
      directCount: contractsRoot.totalContracts,
      activation: continuityBonus,
      usersWithContracts,
    };
  }
}
