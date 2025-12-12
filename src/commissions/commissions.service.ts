import type {
  ReferralTreeData,
  ReferralCommissions,
  Referral,
} from '../interfaces/referral.interfaces';
import { Inject, Injectable } from '@nestjs/common';
import { MockUser } from './data/mock-users.data';
import { MOCK_USERS_TOKEN } from './data/mock-users.provider';
import {
  QualificationConfig,
  QualificationLevel,
  UserQualification,
} from '../interfaces/qualification.interface';
import { Console } from 'console';
import {
  ActiveContractResponse,
  ContractCommission,
  ContractTypeId,
  SupplyType,
} from 'src/interfaces/contract.interfaces';

@Injectable()
export class CommissionsService {
  private readonly MAX_LEVELS = 6;
  private readonly CONTINUITY_MAX_MONTHS = 12;

  private readonly ACTIVATION_BONUS: Record<number, number> = {
    0: 50.0,
    1: 15.0,
    2: 5.5,
    3: 5.0,
    4: 2.5,
    5: 0.5,
  };

  private readonly QUALIFICATIONS: QualificationConfig[] = [
    {
      name: 'starter',
      minDirects: 1,
      maxUnlockedLevel: 0,
      displayName: 'Starter',
    },
    {
      name: 'builder',
      minDirects: 3,
      maxUnlockedLevel: 1,
      displayName: 'Builder',
    },
    {
      name: 'developer',
      minDirects: 5,
      maxUnlockedLevel: 2,
      displayName: 'Developer',
    },
    {
      name: 'innovator',
      minDirects: 7,
      maxUnlockedLevel: 3,
      displayName: 'Innovator',
    },
    {
      name: 'pioneer',
      minDirects: 10,
      maxUnlockedLevel: 4,
      displayName: 'Pioneer',
    },
    {
      name: 'supervisor',
      minDirects: 10,
      maxUnlockedLevel: 5,
      displayName: 'SUPERVISOR',
    },
  ];

  private readonly CONTINUITY_BONUS = [2.5, 1.5, 1.0, 0.6, 0.2, 0.2];

  private readonly LOYALTY_BONUS_BASE = [3.75, 2.25, 1.5, 0.9, 0.3, 0.3];

  private readonly LOYALTY_BONUS_PREMIUM = [5.0, 3.0, 2.0, 1.2, 0.4, 0.4];
  constructor(
    @Inject(MOCK_USERS_TOKEN)
    private readonly mockUsers: Record<string, MockUser>,
  ) {}

  getUserQualificationFromNodes(directCount: number): UserQualification {
    let qualification: QualificationLevel = 'none';
    let maxUnlockedLevel = -1;

    for (const qual of this.QUALIFICATIONS) {
      if (directCount >= qual.minDirects) {
        qualification = qual.name;
        maxUnlockedLevel = qual.maxUnlockedLevel;

        console.log(
          `    Qualifica raggiunta: ${qual.displayName} (${directCount} >= ${qual.minDirects})`,
        );
      } else {
        console.log(
          `    ${qual.displayName}: Servono ${qual.minDirects} diretti (hai ${directCount})`,
        );
      }
    }
    return {
      qualification,
      directReferrals: directCount,
      maxUnlockedLevel,
    };
  }
  calculateActivationBonusFromNodes(
    nodes: Referral[],
    directCount: number,
    contractType: ContractTypeId,
    domesticCount: number,
    businessCount: number,
    usersWithContracts: number[],
    nodesContractInfo: Map<number, ActiveContractResponse>,
  ): ReferralTreeData {
    const rootNode = nodes[0];
    console.log(
      ` ROOT: ${rootNode.email} (cod_u: ${rootNode.cod_u}, depth: ${rootNode.depth})`,
    );
    const isBEenergySmart = contractType === ContractTypeId['BEnergySmart'];
    const directMultiplier = isBEenergySmart ? 0.3 : 1.0;
    const baseBonus = this.ACTIVATION_BONUS[0];
    const domesticBonus = domesticCount * baseBonus * directMultiplier * 1;
    const businessBonus = businessCount * baseBonus * directMultiplier * 2;
    const estimatedDirectBonus = domesticBonus + businessBonus;

    console.log(`\n LIVELLO 0 (Diretti):`);
    if (domesticCount > 0) {
      console.log(
        `   Domestic: ${domesticCount} × €${this.ACTIVATION_BONUS[0]} × ${directMultiplier} × 1 = €${(domesticCount * this.ACTIVATION_BONUS[0] * directMultiplier * 1).toFixed(2)}`,
      );
    }
    if (businessCount > 0) {
      console.log(
        `   Business: ${businessCount} × €${this.ACTIVATION_BONUS[0]} × ${directMultiplier} × 2 = €${(businessCount * this.ACTIVATION_BONUS[0] * directMultiplier * 2).toFixed(2)}`,
      );
    }
    console.log(`TOTALE DIRETTI: €${estimatedDirectBonus.toFixed(2)}\n`);

    const userQual = this.getUserQualificationFromNodes(directCount);
    const maxLevel = isBEenergySmart ? -1 : userQual.maxUnlockedLevel;

    const usersWithoutContract: Array<{
      cod_u: number;
      email: string;
      depth: number;
    }> = [];

    console.log(
      `\n ACTIVATION - ${isBEenergySmart ? 'Benergy Smart (30%)' : 'Eco Zero (100%)'}`,
    );
    console.log(`Diretti: ${directCount} | Max Level: ${maxLevel}`);

    const qualConfig = this.QUALIFICATIONS.find(
      (u) => u.name === userQual.qualification,
    );

    console.log(` QUALIFICA: ${qualConfig?.displayName || 'Nessuna'}`);
    console.log(`DIRETTI VALIDI: ${directCount}`);

    const commissionMap: Record<number, ReferralCommissions> = {};
    let maxDepth = 0;
    let leavesCount = 0;
    let totalPending = 0;
    const contractToSave: ContractCommission[] = [];
    const rootInfo = nodesContractInfo.get(rootNode.cod_u);
    if (rootInfo) {
      const rootToPlay = rootInfo.contracts;
      for (const contract of rootToPlay) {
          console.log(`\n🔍 DEBUG SERVICE - Contratto ${contract.id}:`);
          console.log(`   contract.type: ${contract.type}`);
          console.log(`   contract.isActive: ${contract.isActive}`);
          console.log(`   SupplyType.Domestic: ${SupplyType.Domestic}`);
          console.log(`   SupplyType.Business: ${SupplyType.Business}`);
          console.log(
            `   isDomestic: ${contract.type === SupplyType.Domestic}`,
          );
          console.log(
            `   isBusiness: ${contract.type === SupplyType.Business}`,
          );

        const typeMultiplier = contract.type === SupplyType.Domestic ? 1 : 2;
        console.log(`   typeMultiplier: ${typeMultiplier}`); 

        const contractBonus = baseBonus * directMultiplier * typeMultiplier;
        console.log(
          `   CALCOLO: ${baseBonus} × ${directMultiplier} × ${typeMultiplier} = ${contractBonus}`,
        );

        contractToSave.push({
          contractId: contract.id,
          userId: rootNode.cod_u,
          amount: contractBonus,
          isAvailable: contract.isActive === 1,
          depth: 0,
        });
        console.log(
          `Preparato contratto ${contract.id}: €${contractBonus.toFixed(2)} ${contract.isActive === 1 ? 'AVAILABLE' : 'PENDING'}`,
        );
      }
    }

    const processedNodes: Referral[] = nodes.map((node) => {
      const depth = node.depth;
      const isLevelUnlocked = depth <= maxLevel;
      const hasContract = usersWithContracts.includes(node.cod_u);

      console.log(`isLevelUnlocked: ${isLevelUnlocked}`);
      console.log(`hasValidContract: ${hasContract}`);

      let commissionEarned = 0;
      maxDepth = Math.max(maxDepth, depth);
      let status = '';
      if (depth === 0) {
        console.log(` ROOT: ${node.email} (depth 0 - €0.00)`);

        if (node.haveChildren === 0) {
          leavesCount++;
        }

        return {
          ...node,
          commissionEarned: 0,
          commissionCurrencySymbol: '€',
          commissionCurrencyPrecision: 2,
          status: 'ROOT',
        };
      }

      if (isBEenergySmart) {
        if (node.haveChildren === 0) leavesCount++;

        return {
          ...node,
          commissionEarned: 0,
          commissionCurrencySymbol: '€',
          commissionCurrencyPrecision: 2,
          status: 'BLOCKED_CONTRACT_TYPE',
        };
      }

      if (!hasContract) {
        status = 'NO_CONTRACT';
        commissionEarned = 0;
        usersWithoutContract.push({
          cod_u: node.cod_u,
          email: node.email,
          depth: depth,
        });
        console.log(
          `[NO_CONTRACT] ${node.email} (cod_u: ${node.cod_u}, depth: ${depth}) → €0.00  Iscritto ma senza contratto`,
        );
      } else {
        const nodeInfo = nodesContractInfo.get(node.cod_u);

        if (!nodeInfo) {
          commissionEarned = 0;
          status = 'NO_CONTRACT';
          console.log(`[ERROR] ${node.email} ha contratto ma mancano info`);
        } else {
          const nodeToPay = nodeInfo.contracts;
          const domesticToPay = nodeToPay.filter(
            (c) => c.type === SupplyType.Domestic,
          ).length;
          const businessToPay = nodeToPay.filter(
            (c) => c.type === SupplyType.Business,
          ).length;

          const baseBonusLevel = this.ACTIVATION_BONUS[depth] || 0;
          const domesticBonusNode = domesticToPay * baseBonusLevel * 1;
          const businessBonusNode = businessToPay * baseBonusLevel * 2;
          commissionEarned = domesticBonusNode + businessBonusNode;

          for (const contract of nodeToPay) {
            const typeMultiplier =
              contract.type === SupplyType.Domestic ? 1 : 2;
            const contractBonus = baseBonusLevel * typeMultiplier;
            const contractAvailable =
              contract.isActive === 1 && isLevelUnlocked;

            contractToSave.push({
              contractId: contract.id,
              userId: node.cod_u,
              amount: contractBonus,
              isAvailable: contractAvailable,
              depth: depth,
            });
          }

          if (!isLevelUnlocked) {
            totalPending += commissionEarned;
            status = 'PENDING';
            console.log(
              `[PENDING] ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${commissionEarned.toFixed(2)} Livello non sbloccato (max ${maxLevel})`,
            );
          } else {
            status = 'AVAILABLE';
            if (!commissionMap[depth]) {
              commissionMap[depth] = {
                level: depth,
                users: 0,
                earned: 0,
                currencySymbol: '€',
                currencyPrecision: 2,
              };
            }

            commissionMap[depth].users++;
            commissionMap[depth].earned += commissionEarned;
            console.log(
              `   Level ${depth}: ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${commissionEarned.toFixed(2)} `,
            );
          }
        }
      }

      if (node.haveChildren === 0) {
        leavesCount++;
      }

      return {
        ...node,
        commissionEarned,
        commissionCurrencySymbol: '€',
        commissionCurrencyPrecision: 2,
        status,
      };
    });

    const commissions = Object.values(commissionMap).sort(
      (a, b) => a.level - b.level,
    );

    console.log('\n' + '═'.repeat(70));
    console.log(' RIEPILOGO COMMISSIONI:');

    commissions.forEach((comm) => {
      console.log(
        `   Level ${comm.level}: ${comm.users} ${comm.users === 1 ? 'utente' : 'utenti'} → €${comm.earned.toFixed(2)}`,
      );
    });

    const totalEarnedFromTree = commissions.reduce(
      (sum, c) => sum + c.earned,
      0,
    );
    const grandTotal = estimatedDirectBonus + totalEarnedFromTree;
    console.log(`\nTOTALE Albero: €${totalEarnedFromTree.toFixed(2)}`);
    console.log(` TOTALE COMPLESSIVO: €${grandTotal.toFixed(2)}`);
    console.log('═'.repeat(70) + '\n');
    if (totalPending > 0) {
      console.log(`PENDING: IN ATTESA PAGAMENTO: €${totalPending.toFixed(2)}`);
      console.log(
        ` TOTALE POTENZIALE: €${(grandTotal + totalPending).toFixed(2)}`,
      );
    }
    console.log(
      ` Contratti preparati per salvataggio: ${contractToSave.length}`,
    );
    const availableContracts = contractToSave.filter(
      (c) => c.isAvailable,
    ).length;
    const pendingContracts = contractToSave.filter(
      (c) => !c.isAvailable,
    ).length;
    console.log(`   AVAILABLE: ${availableContracts}`);
    console.log(`   PENDING: ${pendingContracts}`);

    return {
      nodes: processedNodes,
      leaves: leavesCount,
      levels: maxDepth + 1,
      commissions,
      totalPending,
      estimatedDirectBonus,
      grandTotal,
      contractToSave,
    };
  }

  //Continuity

  // calculateBonus(
  //   nodes: Referral[],
  //   directCount: number,
  //   contractType,
  //   domesticCount: number,
  //   businessCount: number,
  //   usersWithContracts: number[],
  //   nodesContractInfo: Map<number, ActiveContractResponse>,
  //   currentMonth: number,
  //   invoiceHistory: Map<string, InvoiceHistoryResponse>,
  // ): ContinuityBonusData {
  //   const rootNode = nodes[0];

  //   console.log('\n' + '═'.repeat(70));
  //   console.log(` CONTINUITY BONUS - Mese ${currentMonth}`);
  //   console.log(` ROOT: ${rootNode.email} (cod_u: ${rootNode.cod_u})`);
  //   console.log('═'.repeat(70));

  //   const isBEenergySmart = contractType === 2;
  //   const directMultiplier = isBEenergySmart ? 0.3 : 1.0;
  //   const userQual = this.getUserQualificationFromNodes(directCount);
  //   const maxLevel = isBEenergySmart ? -1 : userQual.maxUnlockedLevel;
  //   const qualConfig = this.QUALIFICATIONS.find(
  //     (u) => u.name === userQual.qualification,
  //   );
  //   const baseBonus = this.CONTINUITY_BONUS[0];
  //   const domesticBonus = domesticCount * baseBonus * directMultiplier * 1;
  //   const businessBonus = businessCount * baseBonus * directMultiplier * 2;
  //   const estimatedDirectBonus = domesticBonus + businessBonus;
  //   console.log(
  //     `\n LIVELLO 0 (Diretti): ${directCount} utenti → €${estimatedDirectBonus.toFixed(2)}/mese\n`,
  //   );

  //   const contractToSave: ContractCommission[] = [];

  //   console.log(`\n QUALIFICA: ${qualConfig?.displayName || 'Nessuna'}`);
  //   console.log(` DIRETTI VALIDI: ${userQual.directReferrals}`);
  //   console.log(` LIVELLI SBLOCCATI: 0-${userQual.maxUnlockedLevel}\n`);

  //   const commissionMap: Record<number, ReferralCommissions> = {};
  //   let totalMonthlyRecurring = 0;
  //   let totalPaid = 0;
  //   let totalPending = 0;
  //   let totalExpired = 0;
  //   let leavesCount = 0;

  //   const usersWithoutContract: Array<{
  //     cod_u: number;
  //     email: string;
  //     depth: number;
  //   }> = [];

  //   const rootInfo = nodesContractInfo.get(rootNode.cod_u);
  //   if (rootInfo) {
  //     const rootToPay = rootInfo?.contracts.filter((c) => c.paid !== 1);

  //     for (const contract of rootToPay) {
  //       //Recuperiamo i Moccati
  //       const historyKey = `${rootNode.cod_u}-${contract.id}`;
  //       const history = invoiceHistory.get(historyKey);

  //       const isPaid = history?.lastInvoicePaid ?? false;
  //       const consecutiveMonths = history?.consecutivePaidInvoices ?? 0;

  //       let baseBonusLevel = this.CONTINUITY_BONUS[0];
  //       let loyaltyType = 'CONTINUITY';

  //       if (consecutiveMonths >= 25) {
  //         baseBonusLevel = this.LOYALTY_BONUS_PREMIUM[0] || 0;
  //         loyaltyType = 'LOYALTY_PREMIUM';
  //       } else if (consecutiveMonths >= 13) {
  //         baseBonusLevel = this.LOYALTY_BONUS_BASE[0] || 0;
  //         loyaltyType = 'LOYALTRY_BASE';
  //       }

  //       const typeMulituplier = contract.supplyType
  //         ? contract.supplyType === 1
  //           ? 1
  //           : 2
  //         : 1;
  //       const contractBonus =
  //         baseBonusLevel * directMultiplier * typeMulituplier;
  //       // AVAILABLE se: contratto attivo E bolletta pagata
  //       const isAvailable = contract.isActive === 1 && isPaid === true;
  //       contractToSave.push({
  //         contractId: contract.id,
  //         userId: rootNode.cod_u,
  //         amount: contractBonus,
  //         isAvailable: isAvailable,
  //         depth: 0,
  //       });
  //       console.log(
  //         `   ${isAvailable ? 'SI' : 'NO'} Contratto ${contract.id}: €${contractBonus.toFixed(2)} ` +
  //           `${isAvailable ? 'AVAILABLE' : 'PENDING'} (${loyaltyType}, ${consecutiveMonths} mesi)`,
  //       );
  //     }
  //   }

  //   const processedNodes: Referral[] = nodes.map((node) => {
  //     const depth = node.depth;
  //     const hasContract = usersWithContracts.includes(node.cod_u);
  //     let monthlyCommission = 0;
  //     let status = '';

  //     if (depth === 0) {
  //       console.log(` ROOT: ${node.email} (nessuna commissione)`);
  //       if (node.haveChildren === 0) leavesCount++;
  //       return {
  //         ...node,
  //         continuityCommission: 0,
  //         commissionCurrencySymbol: '€',
  //         commissionCurrencyPrecision: 2,
  //         status: 'ROOT',
  //       };
  //     }

  //     if (isBEenergySmart) {
  //       if (node.haveChildren === 0) leavesCount++;

  //       return {
  //         ...node,
  //         continuityCommission: 0,
  //         commissionCurrencySymbol: '€',
  //         commissionCurrencyPrecision: 2,
  //         status: 'BLOCKED_CONTRACT_TYPE',
  //       };
  //     }

  //     const levelUnlocked = depth <= maxLevel;

  //     if (!hasContract) {
  //       status = 'NO_CONTRACT';
  //       monthlyCommission = 0;
  //       usersWithoutContract.push({
  //         cod_u: node.cod_u,
  //         email: node.email,
  //         depth: depth,
  //       });

  //       console.log(
  //         `[NO_CONTRACT] ${node.email} (cod_u: ${node.cod_u}, depth: ${depth}) → €0.00/mese  Iscritto ma senza contratto`,
  //       );
  //     } else {
  //       const nodeInfo = nodesContractInfo.get(node.cod_u);
  //       if (!nodeInfo) {
  //         monthlyCommission = 0;
  //         status = 'NO_CONTRACT';
  //         console.log(`[ERROR] ${node.email} ha contratto ma mancano info`);
  //       } else {
  //         const nodeToPay = nodeInfo.contracts.filter((c) => c.paid !== 1); //Filtra quelli non accreditati

  //         const domesticToPay = nodeToPay.filter(
  //           (c) => c.supplyType === 1 || !c.supplyType,
  //         ).length;
  //         const businessToPay = nodeToPay.filter(
  //           (c) => c.supplyType === 2,
  //         ).length;

  //         //CONTRATTI NETWORK

  //         for (const contract of nodeToPay) {
  //           const historyKey = `${node.cod_u}-${contract.id}`;
  //           const history = invoiceHistory.get(historyKey);

  //           const isPaid = history?.lastInvoicePaid ?? false;
  //           const consecutiveMonths = history?.consecutivePaidInvoices ?? 0;

  //           let baseBonusLevel = this.CONTINUITY_BONUS[depth] || 0;
  //           let loyaltyType = 'CONTINUITY';

  //           if (consecutiveMonths >= 25) {
  //             baseBonusLevel =
  //               this.LOYALTY_BONUS_PREMIUM[depth] || baseBonusLevel;
  //             loyaltyType = 'LOYALTY_PREMIUM';
  //           } else if (consecutiveMonths >= 13) {
  //             baseBonusLevel = this.LOYALTY_BONUS_BASE[depth] || baseBonusLevel;
  //             loyaltyType = 'LOYALTY_BASE';
  //           }

  //           const typeMultiplier = contract.supplyType
  //             ? contract.supplyType === 1
  //               ? 1
  //               : 2
  //             : 1;
  //           const contractBonus = baseBonusLevel * typeMultiplier;

  //           // AVAILABLE se: livello sbloccato E contratto attivo E bolletta pagata
  //           const contractAvailable =
  //             levelUnlocked && contract.isActive === 1 && isPaid === true;

  //           contractToSave.push({
  //             contractId: contract.id,
  //             userId: node.cod_u,
  //             amount: contractBonus,
  //             isAvailable: contractAvailable,
  //             depth: depth,
  //           });
  //         }

  //         //  LOG

  //         monthlyCommission = nodeToPay.reduce((sum, contract) => {
  //           const historyKey = `${node.cod_u}-${contract.id}`;
  //           const history = invoiceHistory.get(historyKey);
  //           const consecutiveMonths = history?.consecutivePaidInvoices ?? 0;

  //           let baseBonusLevel = this.CONTINUITY_BONUS[depth] || 0;
  //           if (consecutiveMonths >= 25) {
  //             baseBonusLevel =
  //               this.LOYALTY_BONUS_PREMIUM[depth] || baseBonusLevel;
  //           } else if (consecutiveMonths >= 13) {
  //             baseBonusLevel = this.LOYALTY_BONUS_BASE[depth] || baseBonusLevel;
  //           }

  //           const typeMultiplier = contract.supplyType
  //             ? contract.supplyType === 1
  //               ? 1
  //               : 2
  //             : 1;
  //           return sum + baseBonusLevel * typeMultiplier;
  //         }, 0);

  //         const hasAnyUnpaid = nodeToPay.some((c) => {
  //           const historyKey = `${node.cod_u}-${c.id}`;
  //           const history = invoiceHistory.get(historyKey);
  //           return history?.lastInvoicePaid !== true;
  //         });

  //         const maxConsecutiveMonths = Math.max(
  //           ...nodeToPay.map((c) => {
  //             const historyKey = `${node.cod_u}-${c.id}`;
  //             const history = invoiceHistory.get(historyKey);
  //             return history?.consecutivePaidInvoices || 0;
  //           }),
  //         );

  //         if (!levelUnlocked) {
  //           status = 'PENDING';
  //           totalPending += monthlyCommission;
  //           console.log(
  //             `[PENDING] ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${monthlyCommission.toFixed(2)}/mese - Livello non sbloccato`,
  //           );
  //         } else if (hasAnyUnpaid) {
  //           status = 'PENDING';
  //           totalPending += monthlyCommission;
  //           console.log(
  //             ` Level ${depth}: ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${monthlyCommission.toFixed(2)}/mese - PENDING (bolletta non pagata)`,
  //           );
  //         } else {
  //           if (!commissionMap[depth]) {
  //             commissionMap[depth] = {
  //               level: depth,
  //               users: 0,
  //               earned: 0,
  //               currencySymbol: '€',
  //               currencyPrecision: 2,
  //             };
  //           }

  //           commissionMap[depth].users++;
  //           commissionMap[depth].earned += monthlyCommission;
  //           totalMonthlyRecurring += monthlyCommission;

  //           if (maxConsecutiveMonths >= 25) {
  //             status = 'LOYALTY_PREMIUM';
  //             console.log(
  //               ` Level ${depth}: ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${monthlyCommission.toFixed(2)}/mese (LOYALTY PREMIUM - ${maxConsecutiveMonths} mesi)`,
  //             );
  //           } else if (maxConsecutiveMonths >= 13) {
  //             status = 'LOYALTY_BASE';
  //             console.log(
  //               ` Level ${depth}: ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${monthlyCommission.toFixed(2)}/mese (LOYALTY BASE - ${maxConsecutiveMonths} mesi)`,
  //             );
  //           } else {
  //             status = 'ACTIVE';
  //             console.log(
  //               ` Level ${depth}: ${node.email} (${domesticToPay}D + ${businessToPay}B) → €${monthlyCommission.toFixed(2)}/mese (CONTINUITY - ${maxConsecutiveMonths} mesi)`,
  //             );
  //           }
  //         }
  //       }
  //     }

  //     if (node.haveChildren === 0) leavesCount++;

  //     return {
  //       ...node,
  //       continuityCommission: monthlyCommission,
  //       commissionCurrencySymbol: '€',
  //       commissionCurrencyPrecision: 2,
  //       status,
  //     };
  //   });

  //   const commissions = Object.values(commissionMap).sort(
  //     (a, b) => a.level - b.level,
  //   );

  //   console.log('\n' + '═'.repeat(50));
  //   console.log(' RIEPILOGO CONTINUITY BONUS (MENSILE):');

  //   commissions.forEach((comm) => {
  //     console.log(
  //       `   Level ${comm.level}: ${comm.users} ${comm.users === 1 ? 'utente' : 'utenti'} → €${comm.earned.toFixed(2)}/mese`,
  //     );
  //   });
  //   const totalFromTree = commissions.reduce((sum, c) => sum + c.earned, 0);
  //   const grandTotal = estimatedDirectBonus + totalFromTree;
  //   const yearlyProjection = grandTotal * this.CONTINUITY_MAX_MONTHS;
  //   console.log(`\n TOTALE ALBERO: €${totalFromTree.toFixed(2)}`);
  //   console.log(`\n TOTALE MENSILE: €${grandTotal.toFixed(2)}`);
  //   console.log(
  //     ` PROIEZIONE ANNUALE (12 mesi): €${yearlyProjection.toFixed(2)}`,
  //   );

  //   if (totalPending > 0) {
  //     console.log(` IN ATTESA PAGAMENTO: €${totalPending.toFixed(2)}`);
  //   }
  //   if (totalExpired > 0) {
  //     console.log(`  PASSATI A LOYALTY: €${totalExpired.toFixed(2)}`);
  //   }

  //   if (usersWithoutContract.length > 0) {
  //     console.log('\n' + '─'.repeat(70));
  //     console.log('  UTENTI ISCRITTI MA SENZA CONTRATTO:');
  //     console.log('─'.repeat(70));

  //     usersWithoutContract.forEach((user) => {
  //       console.log(
  //         `   • [${user.cod_u}] ${user.email} (depth: ${user.depth})`,
  //       );
  //     });

  //     console.log(
  //       `\n   Totale: ${usersWithoutContract.length} utenti senza contratto`,
  //     );
  //     console.log(
  //       "   💡 Questi utenti NON generano commissioni fino all'attivazione del contratto",
  //     );
  //   }

  //   console.log(
  //     `Contratti preparati per salvataggio: ${contractToSave.length}`,
  //   );
  //   const availableContracts = contractToSave.filter(
  //     (c) => c.isAvailable,
  //   ).length;
  //   const pendingContracts = contractToSave.filter(
  //     (c) => !c.isAvailable,
  //   ).length;
  //   console.log(`   AVAILABLE: ${availableContracts}`);
  //   console.log(`   PENDING: ${pendingContracts}`);

  //   console.log('═'.repeat(70) + '\n');

  //   return {
  //     nodes: processedNodes,
  //     leaves: leavesCount,
  //     levels: nodes.reduce((max, n) => Math.max(max, n.depth), 0) + 1,
  //     commissions,
  //     monthlyTotal: grandTotal,
  //     yearlyProjection,
  //     currentMonth,
  //     maxMonths: this.CONTINUITY_MAX_MONTHS,
  //     totalPaid,
  //     totalPending,
  //     totalExpired,
  //     estimatedDirectContinuity: estimatedDirectBonus,
  //     contractToSave,
  //   };
  // }
}
