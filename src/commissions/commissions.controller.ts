import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommissionsService } from './commissions.service';
import { AppService } from 'src/app.service';
import { BinConversion } from 'src/utils/bin-conversion.util';
import { AuthService } from 'src/services/auth.services';
import {
  ActiveContractResponse,
  ContractTypeId,
  SupplyType,
} from 'src/interfaces/contract.interfaces';
import { PaymentsService } from 'src/payment/payments.service';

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

    const rootContractsToPay = contractsRoot.contracts;
    const rootOfferType = contractsRoot.supplyType;
    const domesticCount = rootContractsToPay.filter(
      (c) => c.type === SupplyType.Domestic && c.isActive === 1,
    ).length;

    const businessCount = rootContractsToPay.filter(
      (c) => c.type === SupplyType.Business && c.isActive === 1,
    ).length;

    console.log('Calcolo Activation Bonus');
    console.log(
      `Root: contratti totali=${contractsRoot.contracts.length}, da pagare=${rootContractsToPay.length}`,
    );

    const usersWithContracts: number[] = [];
    const nodesContractInfo: Map<number, ActiveContractResponse> = new Map();

    for (const node of tree.nodes) {
      try {
        const nodeContracts = await this.authService.getActiveContracts(
          node.cod_u,
        );
        const nodeToPay = nodeContracts.contracts;
        if (nodeToPay.length > 0) {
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
        rootContractsToPay.length,
        rootOfferType,
        domesticCount,
        businessCount,
        usersWithContracts,
        nodesContractInfo,
      );

    const grandTotal = activationBonus.grandTotal ?? 0;
    const totalPending = activationBonus.totalPending ?? 0;
    const totalAvailable = grandTotal;
    const contractToSave = activationBonus.contractToSave;

    console.log(`\n Accredito wallet user ${rootUser}:`);
    console.log(`   Available diretti: €${totalAvailable}`);
    console.log(`   Pending: €${totalPending}`);

    let totalPendingAccredited = 0;
    let totalAvailableNetwork = 0;
    let totalAvailableAccredited = 0;

    for (const contractData of contractToSave) {
      const exists = await this.authService.checkIfTransactionExists(
        rootUser,
        contractData.userId,
        contractData.depth,
        contractData.contractId,
      );

      if (exists) {
        if (contractData.isAvailable) {
          const pending = await this.authService.getPendingTransaction(
            rootUser,
            contractData.userId,
            contractData.depth,
            contractData.contractId,
          );

          if (pending) {
            const daysSince = this.authService.getDaysSince(pending.data);

            if (daysSince <= 190) {
              const updated =
                await this.authService.updateTransactionToAvailable(pending.id);

              if (updated) {
                if (contractData.depth === 0) {
                  totalAvailableAccredited += contractData.amount;
                  console.log(
                    ` Pending → AVAILABLE: Contratto diretto ${contractData.contractId} €${contractData.amount.toFixed(2)} (${daysSince} giorni)`,
                  );
                } else {
                  totalAvailableNetwork += contractData.amount;
                  console.log(
                    `Pending → AVAILABLE: Contratto Network ${contractData.contractId} (user ${contractData.userId}) €${contractData.amount.toFixed(2)} (${daysSince} giorni)`,
                  );
                }
              }
            } else {
              console.log(
                `Pending scaduto: Contratto ${contractData.contractId} (${daysSince} giorni)`,
              );
            }
          }
        }

        continue;
      }
      console.log(`DEBUG PRIMA DI SALVARE:`);
      console.log(`   contractId: ${contractData.contractId}`);
      console.log(`   amount: ${contractData.amount}`);
      console.log(`   depth: ${contractData.depth}`);
      console.log(`   isAvailable: ${contractData.isAvailable}`);

      const saved = await this.authService.saveTransaction(
        rootUser,
        contractData.userId,
        contractData.depth,
        contractData.amount,
        contractData.isAvailable,
        contractData.contractId,
      );

      if (saved) {
        if (contractData.isAvailable) {
          if (contractData.depth === 0) {
            totalAvailableAccredited += contractData.amount;
            console.log(
              `DIRETTO: Contratto ${contractData.contractId} (user ${contractData.userId}) €${contractData.amount.toFixed(2)} AVAILABLE`,
            );
          } else {
            totalAvailableNetwork += contractData.amount;
            console.log(
              ` NETWORK: Contratto ${contractData.contractId} (user ${contractData.userId}, depth ${contractData.depth}) €${contractData.amount.toFixed(2)} AVAILABLE`,
            );
          }
        } else {
          totalPendingAccredited += contractData.amount;
          console.log(
            ` ${contractData.depth === 0 ? 'DIRETTO' : 'NETWORK'}: Contratto ${contractData.contractId} €${contractData.amount.toFixed(2)} PENDING`,
          );
        }
      }
    }
    console.log(` Riepilogo:`);
    console.log(
      `   Available diretti: €${totalAvailableAccredited.toFixed(2)}`,
    );
    console.log(
      `   Pending accreditati: €${totalPendingAccredited.toFixed(2)}`,
    );
    console.log(`Available network: €${totalAvailableNetwork.toFixed(2)}`);

    return {
      success: true,
      directCount: rootContractsToPay.length,
      activation: activationBonus,
      usersWithContracts,
      wallet_update: {
        available_credited: totalAvailableAccredited + totalAvailableNetwork,
        pending_credited: totalPendingAccredited,
        pendingToAvailable: totalAvailableNetwork,
        total_credited:
          totalAvailableAccredited +
          totalPendingAccredited +
          totalAvailableNetwork,
      },
    };
  }

  // @Post('continuity')
  // @HttpCode(HttpStatus.OK)
  // async calculateContinuityBonus(@Body() dto: CalculateCommissionsDto) {
  //   const finalPassword = BinConversion.arrayBufferToBase58(
  //     BinConversion.stringToArrayBuffer(dto.password),
  //   );

  //   await this.authService.login(dto.username, finalPassword, 1, null, null);
  //   const tree = await this.authService.getReferralTree();
  //   const rootUser = tree.nodes[0].cod_u;
  //   const contractsRoot = await this.authService.getActiveContracts(rootUser);

  //   console.log('🔄 Calcolo Continuity Bonus');

  //   const usersWithContracts: number[] = [];
  //   const nodesContractInfo: Map<number, ActiveContractResponse> = new Map();

  //   for (const node of tree.nodes) {
  //     try {
  //       const nodeContracts = await this.authService.getActiveContracts(
  //         node.cod_u,
  //       );
  //       if (nodeContracts.totalContracts > 0) {
  //         usersWithContracts.push(node.cod_u);
  //         nodesContractInfo.set(node.cod_u, nodeContracts);
  //       }
  //     } catch (error) {
  //       console.log(`Errore per ${node.cod_u}, nessun contratto`);
  //     }
  //   }

  //   const continuityBonus = this.commissionService.calculateBonus(
  //     tree.nodes,
  //     contractsRoot.totalContracts,
  //     contractsRoot.offerType,
  //     contractsRoot.domesticContracts,
  //     contractsRoot.businessContracts,
  //     usersWithContracts,
  //     nodesContractInfo,
  //     15,
  //   );

  //   const estimatedDirectContinuity =
  //     continuityBonus.estimatedDirectContinuity ?? 0;
  //   const totalPending = continuityBonus.totalPending ?? 0;

  //   console.log(`\n Accredito wallet user ${rootUser}:`);
  //   console.log(`   Continuity diretti: €${estimatedDirectContinuity}`);
  //   console.log(`   Pending network: €${totalPending}`);

  //   let totalAvailableAccredited = 0;
  //   let totalPendingAccredited = 0;
  //   let totalPendingToAvailable = 0;

  //   // DIRETTI (AGGREGATO)

  //   if (estimatedDirectContinuity > 0) {
  //     const exists = await this.authService.checkIfTransactionExists(
  //       rootUser,
  //       rootUser, // Se stesso per diretti
  //       0,
  //       true,
  //     );

  //     if (!exists) {
  //       const saved = await this.authService.saveTransaction(
  //         rootUser,
  //         rootUser,
  //         0,
  //         estimatedDirectContinuity,
  //         true,
  //       );

  //       if (saved) {
  //         totalAvailableAccredited += estimatedDirectContinuity;
  //         console.log(
  //           `  Diretti aggregati salvati: €${estimatedDirectContinuity}`,
  //         );
  //       }
  //     } else {
  //       console.log(`Diretti già salvati`);
  //     }
  //   }

  //   // LOOP NODI NETWORK

  //   for (const node of continuityBonus.nodes) {
  //     // ByPassiamo il root
  //     if (node.depth === 0) continue;

  //     // PENDING NETWORK

  //     if (node.status === 'PENDING' && node.continuityCommission > 0) {
  //       const pending = await this.authService.getPendingTransaction(
  //         rootUser,
  //         node.cod_u,
  //         node.depth,
  //       );

  //       if (pending) {
  //         const daysSince = this.authService.getDaysSince(pending.createdAt);

  //         if (daysSince <= 190) {
  //           totalPendingAccredited += node.continuityCommission;
  //           console.log(
  //             `   ✅ Pending valido: €${node.continuityCommission} (${daysSince} giorni)`,
  //           );
  //         } else {
  //           console.log(`   ⏭️ Pending scaduto: (${daysSince} giorni)`);
  //         }
  //       } else {
  //         const saved = await this.authService.saveTransaction(
  //           rootUser,
  //           node.cod_u,
  //           node.depth,
  //           node.continuityCommission,
  //           false,
  //         );

  //         if (saved) {
  //           totalPendingAccredited += node.continuityCommission;
  //         }
  //       }
  //     }

  //     // AVAILABLE NETWORK (ACTIVE, LOYALTY)

  //     if (
  //       (node.status === 'ACTIVE' ||
  //         node.status === 'LOYALTY_BASE' ||
  //         node.status === 'LOYALTY_PREMIUM') &&
  //       node.continuityCommission > 0
  //     ) {
  //       const pending = await this.authService.getPendingTransaction(
  //         rootUser,
  //         node.cod_u,
  //         node.depth,
  //       );

  //       if (pending) {
  //         const updated = await this.authService.updateTransactionToAvailable(
  //           pending.id,
  //         );

  //         if (updated) {
  //           totalPendingToAvailable += node.continuityCommission;
  //         }
  //       } else {
  //         const exists = await this.authService.checkIfTransactionExists(
  //           rootUser,
  //           node.cod_u,
  //           node.depth,
  //           fi,
  //         );

  //         if (!exists) {
  //           const saved = await this.authService.saveTransaction(
  //             rootUser,
  //             node.cod_u,
  //             node.depth,
  //             node.continuityCommission,
  //             true,
  //           );

  //           if (saved) {
  //             totalPendingToAvailable += node.continuityCommission;
  //           }
  //         }
  //       }
  //     }
  //   }

  //   console.log(`\n Riepilogo:`);
  //   console.log(`   Available diretti: €${totalAvailableAccredited}`);
  //   console.log(`   Pending accreditati: €${totalPendingAccredited}`);
  //   console.log(`   Pending → Available: €${totalPendingToAvailable}`);

  //   return {
  //     success: true,
  //     directCount: contractsRoot.totalContracts,
  //     continuity: continuityBonus,
  //     usersWithContracts,
  //     wallet_update: {
  //       available_credited: totalAvailableAccredited + totalPendingToAvailable,
  //       pending_credited: totalPendingAccredited,
  //       total_credited:
  //         totalAvailableAccredited +
  //         totalPendingAccredited +
  //         totalPendingToAvailable,
  //     },
  //   };
  // }
}
