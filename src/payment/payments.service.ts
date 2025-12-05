import { IsNumber } from 'class-validator';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  ActivateConguaglio,
  BenergyWallet,
  ConguaglioFamiliare,
  ConguaglioStatus,
  PayBollettaConguaglioResponse,
  PayBollettaResponse,
  PendingCommission,
  Transaction,
  TransactionStatus,
  TransactionType,
  WalletBalanceResponse,
} from './interface/payment.interface';
import { combineLatest } from 'rxjs';
import { UseBcDTO } from './dto/use-bc.dto';
import { RequestWithdrawalDto } from './dto/request-withdrawal.dto';
import { payBollettaDTO } from './dto/pay-bolletta.dto';
import { PayBollettaConguaglioDto } from './dto/pay-bolletta-conguaglio.dto';

@Injectable()
export class PaymentsService {
  private wallets: Map<number, BenergyWallet> = new Map();
  private transactionsMap: Map<number, Transaction[]> = new Map();
  private pendingCommissions: PendingCommission[] = [];

  private transactionIdCounter = 1;
  private conguaglioLinks: Map<number, ConguaglioFamiliare> = new Map();
  private conguaglioIdCounter = 1;

  private saveTransaction(userId: number, transaction: Transaction): void {
    if (!this.transactionsMap.has(userId)) {
      this.transactionsMap.set(userId, []);
    }
    this.transactionsMap.get(userId)!.push(transaction);
    console.log(
      ` [MOCK] Transazione salvata in memoria (ID: ${transaction.id})`,
    );
  }

  private generateTransactionId(): number {
    return this.transactionIdCounter++;
  }

  private loadOrCreateWallet(userId: number): BenergyWallet {
    if (!this.wallets.has(userId)) {
      const newWallet: BenergyWallet = {
        user_id: userId,
        balance_available: 0,
        balance_pending: 0,
        balance: 0,
        currency: 'BC',
        last_updated: new Date(),
      };
      this.wallets.set(userId, newWallet);
      return newWallet;
    }
    return this.wallets.get(userId)!;
  }

  getBalance(userId: number): WalletBalanceResponse {
    const wallet = this.loadOrCreateWallet(userId);

    return {
      balance: wallet.balance,
      currency: wallet.currency,
      available_for_withdrawal: wallet.balance_available,
      pending_commissions: wallet.balance_pending,
    };
  }

  async creditWallet(
    userId: number,
    amount: number,
    type: TransactionType,
    isPending: boolean = false,
  ): Promise<Transaction> {
    const wallet = this.loadOrCreateWallet(userId);

    const balanceBefore = wallet.balance;
    const balanceAfter = balanceBefore + amount; //QUi aggiungo i BC

    if (isPending) {
      //Aggiorno I pending
      wallet.balance_pending += amount;
    } else {
      wallet.balance_available += amount;
    }
    wallet.balance = balanceAfter;
    wallet.last_updated = new Date();

    const transaction: Transaction = {
      id: this.generateTransactionId(),
      user_id: userId,
      type: type,
      amount: amount,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      status: TransactionStatus.COMPLETED,
      description: isPending
        ? 'Commissione Guadagnata (Pending)'
        : 'Commissione Guadagnata',
      created_at: new Date(),
    };
    this.saveTransaction(userId, transaction);
    console.log(
      ` Accreditati €${amount} (${isPending ? 'PENDING' : 'AVAILABLE'}) a user ${userId} - Nuovo saldo: €${balanceAfter}`,
    );

    return transaction;
  }

  async debitWallet(
    userId: number,
    amount: number,
    type: TransactionType,
    description?: string,
  ): Promise<Transaction> {
    const wallet = this.loadOrCreateWallet(userId);

    if (type === TransactionType.CASH_WITHDRAWAL) {
      //Preleviamo solo da Quelli Available
      if (wallet.balance_available < amount) {
        throw new BadRequestException(
          `Saldo disponibile insufficiente. Disponibili: €${wallet.balance_available}, Richiesti: €${amount}`,
        );
      }
      wallet.balance_available -= amount;
    } else {
      const totalUsable = wallet.balance_available + wallet.balance_pending;
      if (totalUsable < amount) {
        throw new BadRequestException(
          `Saldo insufficiente. Disponibili: €${totalUsable}, Richiesti: €${amount}`,
        );
      }

      if (wallet.balance_available >= amount) {
        wallet.balance_available -= amount;
      } else {
        const remaining = amount - wallet.balance_available;
        wallet.balance_available = 0;
        wallet.balance_pending -= amount;
      }
    }

    const balanceBefore = wallet.balance;
    wallet.balance = -amount;
    const balanceAfter = wallet.balance;
    wallet.last_updated = new Date();

    const transaction: Transaction = {
      id: this.generateTransactionId(),
      user_id: userId,
      type: type,
      amount: -amount,
      balance_before: balanceBefore,
      balance_after: balanceAfter,
      status: TransactionStatus.COMPLETED,
      description: description || 'Uso BC',
      created_at: new Date(),
    };
    this.saveTransaction(userId, transaction);
    console.log(
      `Scalati €${amount} a user ${userId} - Nuovo saldo: €${balanceAfter}`,
    );

    return transaction;
  }

  async useBc(userId: number, dto: UseBcDTO) {
    const wallet = this.loadOrCreateWallet(userId);

    if (wallet.balance < dto.amount) {
      throw new BadRequestException(
        `Saldo insufficiente. Disponibili: €${wallet.balance}, Richiesti: €${dto.amount}`,
      );
    }

    const useTransaction = await this.debitWallet(
      userId,
      dto.amount,
      TransactionType.CASH_WITHDRAWAL,
      dto.reason,
    );

    return {
      success: true,
      transaction_id: useTransaction.id,
      amount_used: dto.amount,
      new_balance: wallet.balance,
    };
  }

  async requestWithdrawal(userId: number, dto: RequestWithdrawalDto) {
    if (dto.amount < 150) {
      throw new BadRequestException('Importo minimo per prelievo: €150');
    }

    const wallet = this.loadOrCreateWallet(userId);
    const balance = this.getBalance(userId);

    if (balance.available_for_withdrawal < dto.amount) {
      throw new BadRequestException(
        `Saldo disponibile insufficiente. Disponibili: €${balance.available_for_withdrawal}, Richiesti: €${dto.amount}`,
      );
    }

    const canWithdraw = await this.checkWithdrawalConditions(userId);
    if (!canWithdraw.can_withdraw) {
      throw new ForbiddenException(
        `Non puoi prelevare. Motivi: ${canWithdraw.reasons.join(', ')}`,
      );
    }

    const transactionAllowed = await this.debitWallet(
      userId,
      dto.amount,
      TransactionType.CASH_WITHDRAWAL,
      'Richiesta Prelievo Contanti',
    );

    return {
      success: true,
      transaction_id: transactionAllowed.id,
      amount_withdraw: dto.amount,
      new_balance: wallet.balance,
      processing_note: 'Il prelievo ..',
    };
  }

  private async checkWithdrawalConditions(
    userId: number,
  ): Promise<{ can_withdraw: boolean; reasons: string[] }> {
    const reasons: string[] = [];

    const MOCK_HAS_IVD = true;
    const MOCK_LEVEL_UNLOCKED = true;
    const MOCK_INVOICE_PAID = true;

    // 1. Check IVD attivo
    if (!MOCK_HAS_IVD) {
      reasons.push('Mandato IVD non attivo');
    }

    // 2. Check livello sbloccato
    if (!MOCK_LEVEL_UNLOCKED) {
      reasons.push('Livello non sbloccato per queste commissioni');
    }

    // 3. Check fattura pagata
    if (!MOCK_INVOICE_PAID) {
      reasons.push('Fattura non pagata');
    }

    // Log per debug
    const status = reasons.length === 0 ? ' prelievo ok' : 'prelievo bloccato';
    console.log(` [MOCK] Check prelievo user ${userId}: ${status}`);
    if (reasons.length > 0) {
      console.log(` Motivi blocco: ${reasons.join(', ')}`);
    }

    return {
      can_withdraw: reasons.length === 0,
      reasons,
    };
  }

  async getTransaction(userId: number): Promise<Transaction[]> {
    const transactions = this.transactionsMap.get(userId) || [];

    return transactions?.sort(
      (a, b) => b.created_at.getTime() - a.created_at.getTime(),
    );
  }

  async ActivateConguaglioFamiliare(
    dto: ActivateConguaglio,
  ): Promise<ConguaglioFamiliare> {
    this.loadOrCreateWallet(dto.membro_user_id);
    this.loadOrCreateWallet(dto.cliente_user_id);

    const existing = Array.from(this.conguaglioLinks.values()).find(
      (c) =>
        c.cliente_user_id === dto.cliente_user_id &&
        c.status === ConguaglioStatus.ACTIVE,
    );

    if (existing) {
      throw new BadRequestException(
        `Conguaglio già attivo per cliente ${dto.cliente_user_id} con membro ${existing.membro_user_id}`,
      );
    }

    const conguaglio: ConguaglioFamiliare = {
      id: this.conguaglioIdCounter++,
      cliente_user_id: dto.cliente_user_id,
      membro_user_id: dto.membro_user_id,
      status: ConguaglioStatus.ACTIVE,
      requested_at: new Date(),
      approved_by_member_at: new Date(),
      approved_by_admin_at: new Date(),
      activated_at: new Date(),
      notes: dto.notes,
    };

    this.conguaglioLinks.set(conguaglio.id, conguaglio);

    console.log(
      `Conguaglio familiare attivato: Cliente ${dto.cliente_user_id} → Membro ${dto.membro_user_id}`,
    );

    return conguaglio;
  }

  async payBollettaConguglio(
    dto: PayBollettaConguaglioDto,
  ): Promise<PayBollettaConguaglioResponse> {
    const clienteId = dto.cliente_user_id;

    const findConguaglio = Array.from(this.conguaglioLinks.values()).find(
      (c) =>
        c.cliente_user_id === clienteId && c.status === ConguaglioStatus.ACTIVE,
    );

    if (!findConguaglio) {
      throw new BadRequestException(
        `Nessun conguaglio familiare attivo per cliente ${clienteId}`,
      );
    }

    const membroId = findConguaglio.membro_user_id;

    const walletMebro = this.loadOrCreateWallet(membroId);

    const bcAvailable = walletMebro.balance;
    const bcToUse = Math.min(bcAvailable, dto.bolletta_amount);
    const remainingAmount = dto.bolletta_amount - bcToUse;

    if (bcToUse > 0) {
      await this.debitWallet(
        membroId,
        bcToUse,
        TransactionType.BOLLETTA_PAYMENT,
        `Conguaglio familiare: Pagamento bolletta ${dto.bolletta_id} per cliente ${clienteId}`,
      );
    }
    console.log(
      `Conguaglio: Bolletta ${dto.bolletta_id} cliente ${clienteId} → Pagata da membro ${membroId}: €${bcToUse} BC, Residuo: €${remainingAmount}`,
    );
    return {
      success: true,
      bolletta_id: dto.bolletta_id,
      bolletta_amount: dto.bolletta_amount,
      bc_used: bcToUse,
      remaining_amount: remainingAmount,
      paid_by_user_id: membroId,
      cliente_user_id: clienteId,
      new_balance_membro: walletMebro.balance,
    };
  }

  async verificaConguaglioStatus(
    clientUserId: number,
  ): Promise<ConguaglioFamiliare | null> {
    const statusConguaglio = Array.from(this.conguaglioLinks.values()).find(
      (c) =>
        c.cliente_user_id === clientUserId &&
        c.status === ConguaglioStatus.ACTIVE,
    );
    return statusConguaglio || null;
  }

  //PAGAMENTO BOLLETTA

  async payBolletta(
    userId: number,
    dto: payBollettaDTO,
  ): Promise<PayBollettaResponse> {
    const wallet = this.loadOrCreateWallet(userId);

    const bcAvailable = wallet.balance;
    const bcToUse = Math.min(bcAvailable, dto.bolletta_amount);
    const remainingAmount = dto.bolletta_amount - bcToUse;

    if (bcToUse > 0) {
      await this.debitWallet(
        userId,
        bcToUse,
        TransactionType.BOLLETTA_PAYMENT,
        `Pagamento bolletta ${dto.bolletta_id}`,
      );
    }

    console.log(
      `Bolletta ${dto.bolletta_id} user ${userId}: €${dto.bolletta_amount} → Usati €${bcToUse} BC, Residuo: €${remainingAmount}`,
    );

    return {
      success: true,
      bolletta_id: dto.bolletta_id,
      bolletta_amount: dto.bolletta_amount,
      bc_used: bcToUse,
      remaining_amount: remainingAmount,
      new_balance: wallet.balance,
    };
  }

  async checkAndCreditPending(
    userId: number,
    fromUserId: number,
    level: number,
    amount: number,
  ): Promise<boolean> {
    const exiting = this.pendingCommissions.find(
      (p) =>
        p.userId === userId && p.fromUserId === userId && p.level === level,
    );

    if (exiting) {
      const daysSince = this.checkDayPending(exiting.erogateAt);

      if (daysSince > 190) {
        console.log(
          ` Pending SCADUTO (${daysSince} > 190 giorni) - NON accredito`,
        );
        this.pendingCommissions = this.pendingCommissions.filter(
          (p) =>
            !(
              p.userId === userId &&
              p.fromUserId === userId &&
              p.level === level
            ),
        );
        return false;
      }
      console.log(
        `Pending ancora valido (${190 - daysSince} giorni rimanenti)`,
      );
      return true;
    } else {
      console.log(
        `Prima erogazione pending: user ${userId} da ${fromUserId} (level ${level})`,
      );
      this.pendingCommissions.push({
        userId,
        fromUserId,
        level,
        amount,
        erogateAt: new Date(),
      });
      return true;
    }
  }

  async removePendingfromArray(
    userId: number,
    fromUserId: number,
    level: number,
  ): Promise<void> {
    //Elimina pending

    this.pendingCommissions = this.pendingCommissions.filter(
      (p) =>
        !(p.userId === userId && p.fromUserId === userId && p.level === level),
    );
    console.log(
      `Rimosso tracking pending: user ${userId} da ${fromUserId} (level ${level}) - ora available`,
    );
  }

  private checkDayPending(date: Date): number {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const diffDays = Math.floor(diff / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  async resetWallet(
    userId: number,
  ): Promise<{ success: boolean; message: string }> {
    this.wallets.delete(userId);
    this.transactionsMap.delete(userId);
    console.log(`Wallet user ${userId} resettato`);

    return {
      success: true,
      message: `Wallet user ${userId} resettato con successo`,
    };
  }

  async handleAvailable(
    userId: number,
    fromUserId: number,
    level: number,
  ): Promise<boolean> {
    const index = this.pendingCommissions.findIndex(
      (p) =>
        p.userId === userId && p.fromUserId === fromUserId && p.level === level,
    );
    if (index !== -1) {
      this.pendingCommissions.splice(index, 1);
      console.log(`Available accreditato, rimosso da pending`);
      return true;
    } else {
      console.log(` Non trovato pending, già accreditato`);
      return false;
    }
  }
}
