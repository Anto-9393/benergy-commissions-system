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

    console.log('🔄 Calcolo Activation Bonus');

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

    const grandTotal = activationBonus.grandTotal ?? 0;
    const totalPending = activationBonus.totalPending ?? 0;
    const totalAvailable = grandTotal;

    console.log(`\n💰 Accredito wallet user ${rootUser}:`);
    console.log(`   Available diretti: €${totalAvailable}`);
    console.log(`   Pending: €${totalPending}`);

    let totalPendingAccredited = 0;
    let totalPendingToAvailable = 0;
    let totalAvailableAccredited = 0;

    // ═══════════════════════════════════════════════════
    // LOOP TUTTI I NODI
    // ═══════════════════════════════════════════════════

    for (const node of activationBonus.nodes) {
      // ════════════════════════════════════════
      // AVAILABLE DIRETTI (livello 0)
      // ════════════════════════════════════════

      if (node.depth === 0 && node.commissionEarned > 0) {
        const exists = await this.authService.checkIfTransactionExists(
          rootUser,
          node.cod_u,
          0,
          true,
        );

        if (!exists) {
          const saved = await this.authService.saveTransaction(
            rootUser,
            node.cod_u,
            0,
            node.commissionEarned,
            true,
          );

          if (saved) {
            totalAvailableAccredited += node.commissionEarned;
          }
        }
      }

      // ════════════════════════════════════════
      // PENDING NETWORK
      // ════════════════════════════════════════

      if (node.status === 'PENDING' && node.commissionEarned > 0) {
        const pending = await this.authService.getPendingTransaction(
          rootUser,
          node.cod_u,
          node.depth,
        );

        if (pending) {
          const daysSince = this.authService.getDaysSince(
            new Date(pending.createdAt),
          );

          if (daysSince <= 190) {
            totalPendingAccredited += node.commissionEarned;
            console.log(
              `   ✅ Pending valido: €${node.commissionEarned} (${daysSince} giorni)`,
            );
          } else {
            console.log(`   ⏭️ Pending scaduto: (${daysSince} giorni)`);
          }
        } else {
          const saved = await this.authService.saveTransaction(
            rootUser,
            node.cod_u,
            node.depth,
            node.commissionEarned,
            false,
          );

          if (saved) {
            totalPendingAccredited += node.commissionEarned;
          }
        }
      }

      // ════════════════════════════════════════
      // AVAILABLE NETWORK (ex-pending)
      // ════════════════════════════════════════

      if (
        node.status === 'AVAILABLE' &&
        node.depth > 0 &&
        node.commissionEarned > 0
      ) {
        const pending = await this.authService.getPendingTransaction(
          rootUser,
          node.cod_u,
          node.depth,
        );

        if (pending) {
          const updated = await this.authService.updateTransactionToAvailable(
            pending.id,
          );

          if (updated) {
            totalPendingToAvailable += node.commissionEarned;
          }
        } else {
          const exists = await this.authService.checkIfTransactionExists(
            rootUser,
            node.cod_u,
            node.depth,
            true,
          );

          if (!exists) {
            const saved = await this.authService.saveTransaction(
              rootUser,
              node.cod_u,
              node.depth,
              node.commissionEarned,
              true,
            );

            if (saved) {
              totalPendingToAvailable += node.commissionEarned;
            }
          }
        }
      }
    } // ← CHIUDE IL LOOP (tutti e 3 i blocchi DENTRO!)

    console.log(`\n📊 Riepilogo:`);
    console.log(`   Available diretti: €${totalAvailableAccredited}`);
    console.log(`   Pending accreditati: €${totalPendingAccredited}`);
    console.log(`   Pending → Available: €${totalPendingToAvailable}`);

    return {
      success: true,
      directCount: contractsRoot.totalContracts,
      activation: activationBonus,
      usersWithContracts,
      wallet_update: {
        available_credited: totalAvailableAccredited + totalPendingToAvailable,
        pending_credited: totalPendingAccredited,
        total_credited:
          totalAvailableAccredited +
          totalPendingAccredited +
          totalPendingToAvailable,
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
