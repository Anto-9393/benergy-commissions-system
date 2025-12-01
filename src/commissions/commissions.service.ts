import type {
  ReferralTreeData,
  ReferralCommissions,
  Referral,
  ContinuityBonusData,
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
  ContractTypeId,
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

  private readonly LOYALTY_BONUS_BASE: Record<number, number> = {
    0: 3.0,
    1: 0.75,
    2: 0.5,
    3: 0.35,
    4: 0.2,
    5: 0.15,
  };

  private readonly LOYALTY_BONUS_PREMIUM: Record<number, number> = {
    0: 3.5,
    1: 1.0,
    2: 0.7,
    3: 0.5,
    4: 0.3,
    5: 0.2,
  };

  private readonly UTILITY_MULTIPLIER = {
    domestic: 1,
    business: 2,
  };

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
    const isBEenergySmart = contractType === 2;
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

    const processedNodes: Referral[] = nodes.map((node) => {
      const depth = node.depth;
      const isLevelUnlocked = depth <= maxLevel;
      const hasContract = usersWithContracts.includes(node.cod_u);

      console.log(`isLevelUnlocked: ${isLevelUnlocked}`);
      console.log(`hasValidContract: ${hasContract}`);

      let commissisionEarned = 0;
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
          commissisionEarned: 0,
          commissionCurrencySymbol: '€',
          commissionCurrencyPrecision: 2,
          status: 'BLOCKED_CONTRACT_TYPE',
        };
      }

      if (!hasContract) {
        status = 'NO_CONTRACT';
        commissisionEarned = 0;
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
          commissisionEarned = 0;
          status = 'NO_CONTRACT';
          console.log(`[ERROR] ${node.email} ha contratto ma mancano info`);
        } else {
          const baseBonusLevel = this.ACTIVATION_BONUS[depth] || 0;
          const domesticBonusNode =
            nodeInfo.domesticContracts * baseBonusLevel * 1;
          const businessBonusNode =
            nodeInfo.businessContracts * baseBonusLevel * 2;
          commissisionEarned = domesticBonusNode + businessBonusNode;
          if (!isLevelUnlocked) {
            totalPending += commissisionEarned;
            status = 'PENDING';
            console.log(
              `[PENDING] ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${commissisionEarned.toFixed(2)} Livello non sbloccato (max ${maxLevel})`,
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
            commissionMap[depth].earned += commissisionEarned;
            console.log(
              `   Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${commissisionEarned.toFixed(2)} `,
            );
          }
        }
      }

      if (node.haveChildren === 0) {
        leavesCount++;
      }

      return {
        ...node,
        commissisionEarned,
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

    return {
      nodes: processedNodes,
      leaves: leavesCount,
      levels: maxDepth + 1,
      commissions,
      totalPending,
      estimatedDirectBonus,
      grandTotal,
    };
  }

  //Continuity

  calculateBonus(
    nodes: Referral[],
    directCount: number,
    contractType,
    domesticCount: number,
    businessCount: number,
    usersWithContracts: number[],
    nodesContractInfo: Map<number, ActiveContractResponse>,

    currentMonth: number = 1,
  ): ContinuityBonusData {
    const rootNode = nodes[0];

    console.log('\n' + '═'.repeat(70));
    console.log(` CONTINUITY BONUS - Mese ${currentMonth}`);
    console.log(` ROOT: ${rootNode.email} (cod_u: ${rootNode.cod_u})`);
    console.log('═'.repeat(70));

    const isBEenergySmart = contractType === 2;
    const directMultiplier = isBEenergySmart ? 0.3 : 1.0;
    const userQual = this.getUserQualificationFromNodes(directCount);
    const maxLevel = isBEenergySmart ? -1 : userQual.maxUnlockedLevel;
    const qualConfig = this.QUALIFICATIONS.find(
      (u) => u.name === userQual.qualification,
    );
    const baseBonus = this.CONTINUITY_BONUS[0];
    const domesticBonus = domesticCount * baseBonus * directMultiplier * 1;
    const businessBonus = businessCount * baseBonus * directMultiplier * 2;
    const estimatedDirectBonus = domesticBonus + businessBonus;
    console.log(
      `\n LIVELLO 0 (Diretti): ${directCount} utenti → €${estimatedDirectBonus.toFixed(2)}/mese\n`,
    );

    console.log(`\n QUALIFICA: ${qualConfig?.displayName || 'Nessuna'}`);
    console.log(` DIRETTI VALIDI: ${userQual.directReferrals}`);
    console.log(` LIVELLI SBLOCCATI: 0-${userQual.maxUnlockedLevel}\n`);

    const commissionMap: Record<number, ReferralCommissions> = {};
    let totalMonthlyRecurring = 0;
    let totalPaid = 0;
    let totalPending = 0;
    let totalExpired = 0;
    let leavesCount = 0;

    const usersWithoutContract: Array<{
      cod_u: number;
      email: string;
      depth: number;
    }> = [];

    const processedNodes: Referral[] = nodes.map((node) => {
      const depth = node.depth;
      const hasContract = usersWithContracts.includes(node.cod_u);
      let monthlyCommission = 0;
      let status = '';

      if (depth === 0) {
        console.log(` ROOT: ${node.email} (nessuna commissione)`);
        if (node.haveChildren === 0) leavesCount++;
        return {
          ...node,
          continuityCommission: 0,
          commissionCurrencySymbol: '€',
          commissionCurrencyPrecision: 2,
          status: 'ROOT',
        };
      }

      if (isBEenergySmart) {
        if (node.haveChildren === 0) leavesCount++;

        return {
          ...node,
          continuityCommission: 0,
          commissionCurrencySymbol: '€',
          commissionCurrencyPrecision: 2,
          status: 'BLOCKED_CONTRACT_TYPE',
        };
      }

      const levelUnlocked = depth <= maxLevel;
      const isActive = node.isContractActive === true;
      const isPaid = node.isInvoicePaid === true;
      const monthsActive = node.monthsActive || 0;
      const withInPeriod =
        monthsActive > 0 && monthsActive <= this.CONTINUITY_MAX_MONTHS;

      if (!hasContract) {
        status = 'NO_CONTRACT';
        monthlyCommission = 0;
        usersWithoutContract.push({
          cod_u: node.cod_u,
          email: node.email,
          depth: depth,
        });

        console.log(
          `[NO_CONTRACT] ${node.email} (cod_u: ${node.cod_u}, depth: ${depth}) → €0.00/mese  Iscritto ma senza contratto`,
        );
      } else {
        const nodeInfo = nodesContractInfo.get(node.cod_u);
        if (!nodeInfo) {
          monthlyCommission = 0;
          status = 'NO_CONTRACT';
          console.log(`[ERROR] ${node.email} ha contratto ma mancano info`);
        } else {
          if (!levelUnlocked) {
            const baseBonusLevel = this.CONTINUITY_BONUS[depth] || 0;
            const domesticBonusNode =
              nodeInfo.domesticContracts * baseBonusLevel * 1;
            const businessBonusNode =
              nodeInfo.businessContracts * baseBonusLevel * 2;
            monthlyCommission = domesticBonusNode + businessBonusNode;
            status = 'PENDING';
            totalPending += monthlyCommission;
            console.log(
              `[PENDING] ${node.email} (cod_u: ${node.cod_u}, depth: ${depth}) → €${monthlyCommission.toFixed(2)}/mese Livello non sbloccato`,
            );
          } else if (!withInPeriod && monthsActive >= 25) {
            const baseBonusLevel = this.LOYALTY_BONUS_PREMIUM[depth] || 0;
            const domesticBonusNode =
              nodeInfo.domesticContracts * baseBonusLevel * 1;
            const businessBonusNode =
              nodeInfo.businessContracts * baseBonusLevel * 2;
            monthlyCommission = domesticBonusNode + businessBonusNode;

            if (isPaid) {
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
              commissionMap[depth].earned += monthlyCommission;
              totalMonthlyRecurring += monthlyCommission;
              totalPaid += monthlyCommission;
              console.log(
                `   ${'  '.repeat(depth)} Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${monthlyCommission.toFixed(2)}/mese (LOYALTY PREMIUM - mese ${monthsActive})`,
              );

              status = 'LOYALTY_PREMIUM';
            } else {
              totalPending += monthlyCommission;
              console.log(
                `   ${'  '.repeat(depth)}⏳ Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${monthlyCommission.toFixed(2)}/mese (LOYALTY PREMIUM - PENDING)`,
              );
              status = 'PENDING';
            }
          } else if (!withInPeriod && monthsActive >= 13) {
            const baseBonusLevel = this.LOYALTY_BONUS_BASE[depth] || 0;
            const domesticBonusNode =
              nodeInfo.domesticContracts * baseBonusLevel * 1;
            const businessBonusNode =
              nodeInfo.businessContracts * baseBonusLevel * 2;
            monthlyCommission = domesticBonusNode + businessBonusNode;

            if (isPaid) {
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
              commissionMap[depth].earned += monthlyCommission;
              totalMonthlyRecurring += monthlyCommission;
              totalPaid += monthlyCommission;
              console.log(
                `   ${'  '.repeat(depth)} Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${monthlyCommission.toFixed(2)}/mese (LOYALTY BASE - mese ${monthsActive})`,
              );

              status = 'LOYALTY_BASE';
            } else {
              totalPending += monthlyCommission;
              console.log(
                `   ${'  '.repeat(depth)} Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${monthlyCommission.toFixed(2)}/mese (LOYALTY BASE - PENDING)`,
              );
              status = 'PENDING';
            }
          } else if (!isPaid) {
            const baseBonusLevel = this.CONTINUITY_BONUS[depth] || 0;
            const domesticBonusNode =
              nodeInfo.domesticContracts * baseBonusLevel * 1;
            const businessBonusNode =
              nodeInfo.businessContracts * baseBonusLevel * 2;
            monthlyCommission = domesticBonusNode + businessBonusNode;
            totalPending += monthlyCommission;
            status = 'PENDING';
            console.log(
              `   ${'  '.repeat(depth)} Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${monthlyCommission.toFixed(2)}/mese (PENDING: Pagamento)`,
            );
          } else {
            const baseBonusLevel = this.CONTINUITY_BONUS[depth] || 0;
            const domesticBonusNode =
              nodeInfo.domesticContracts * baseBonusLevel * 1;
            const businessBonusNode =
              nodeInfo.businessContracts * baseBonusLevel * 2;
            monthlyCommission = domesticBonusNode + businessBonusNode;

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
            commissionMap[depth].earned += monthlyCommission;
            totalMonthlyRecurring += monthlyCommission;
            totalPaid += monthlyCommission;
            console.log(
              `   ${'  '.repeat(depth)} Level ${depth}: ${node.email} (${nodeInfo.domesticContracts}D + ${nodeInfo.businessContracts}B) → €${monthlyCommission.toFixed(2)}/mese (mese ${monthsActive}/${this.CONTINUITY_MAX_MONTHS})`,
            );

            status = 'ACTIVE';
          }
        }
      }

      if (node.haveChildren === 0) leavesCount++;

      return {
        ...node,
        continuityCommission: monthlyCommission,
        commissionCurrencySymbol: '€',
        commissionCurrencyPrecision: 2,
        status,
      };
    });

    const commissions = Object.values(commissionMap).sort(
      (a, b) => a.level - b.level,
    );

    console.log('\n' + '═'.repeat(50));
    console.log(' RIEPILOGO CONTINUITY BONUS (MENSILE):');

    commissions.forEach((comm) => {
      console.log(
        `   Level ${comm.level}: ${comm.users} ${comm.users === 1 ? 'utente' : 'utenti'} → €${comm.earned.toFixed(2)}/mese`,
      );
    });
    const totalFromTree = commissions.reduce((sum, c) => sum + c.earned, 0);
    const grandTotal = estimatedDirectBonus + totalFromTree;
    const yearlyProjection = grandTotal * this.CONTINUITY_MAX_MONTHS;
    console.log(`\n TOTALE ALBERO: €${totalFromTree.toFixed(2)}`);
    console.log(`\n TOTALE MENSILE: €${grandTotal.toFixed(2)}`);
    console.log(
      ` PROIEZIONE ANNUALE (12 mesi): €${yearlyProjection.toFixed(2)}`,
    );

    if (totalPending > 0) {
      console.log(` IN ATTESA PAGAMENTO: €${totalPending.toFixed(2)}`);
    }
    if (totalExpired > 0) {
      console.log(`  PASSATI A LOYALTY: €${totalExpired.toFixed(2)}`);
    }

    if (usersWithoutContract.length > 0) {
      console.log('\n' + '─'.repeat(70));
      console.log('  UTENTI ISCRITTI MA SENZA CONTRATTO:');
      console.log('─'.repeat(70));

      usersWithoutContract.forEach((user) => {
        console.log(
          `   • [${user.cod_u}] ${user.email} (depth: ${user.depth})`,
        );
      });

      console.log(
        `\n   Totale: ${usersWithoutContract.length} utenti senza contratto`,
      );
      console.log(
        "   💡 Questi utenti NON generano commissioni fino all'attivazione del contratto",
      );
    }

    console.log('═'.repeat(70) + '\n');

    return {
      nodes: processedNodes,
      leaves: leavesCount,
      levels: nodes.reduce((max, n) => Math.max(max, n.depth), 0) + 1,
      commissions,
      monthlyTotal: grandTotal,
      yearlyProjection,
      currentMonth,
      maxMonths: this.CONTINUITY_MAX_MONTHS,
      totalPaid,
      totalPending,
      totalExpired,
      estimatedDirectContinuity: estimatedDirectBonus,
    };
  }
}
