import { Transaction } from './../payment/interface/payment.interface';
// src/services/auth.service.ts
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';
import { LoginResponse } from '../interfaces/auth.interfaces';
import { ActiveContractResponse } from 'src/interfaces/contract.interfaces';
import { from } from 'rxjs';
import { InvoiceHistoryResponse } from 'src/interfaces/referral.interfaces';

@Injectable()
export class AuthService {
  private readonly baseUrl = 'https://test.loonar.it:8105';
  private readonly apiToken = '8F39D289C2D21ABA1D95845FF5F26BE1';
  private authToken: string | null = null;
  private readonly walletApiUrl = 'https://test.loonar.it:8105/wallet';
  private readonly USE_WALLET_CHECKS = false;

  async login(
    username: string,
    password: string,
    pixelRatio: number,
    code2FA: string | null,
    referralCode: string | null,
  ): Promise<LoginResponse> {
    try {
      console.log(' Login...');
      console.log('Username:', username);
      console.log('Password:', password);

      const payload = {
        username,
        password,
        code2FA,
        pixelRatio,
        referralCode,
      };

      const response = await axios.post<LoginResponse>(
        `${this.baseUrl}/public/login-original`,
        payload,
        {
          headers: {
            accept: 'application/json, text/plain, */*',
            authorization: this.apiToken,
            'content-type': 'application/json',
            language: 'it-IT',
          },
        },
      );

      this.authToken = response.data.token;

      console.log(' Login OK!');
      console.log('Token:', this.authToken);
      console.log('ID Utente:', response.data.id_utente);

      return response.data;
    } catch (error) {
      console.error(' Login fallito:', error.response?.data || error.message);
      throw new HttpException(
        'Login fallito',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getUserTransaction(userId: number): Promise<
    Array<{
      id: number;
      userId: number;
      fromUserId: number;
      level: number;
      quantity: number;
      data: string;
      available: number;
      contractId: number;
      paid: boolean;
    }>
  > {
    try {
      console.log(` GET /wallet/transactions/${userId}`);
      const response = await axios.get(
        `${this.walletApiUrl}/transactions/${userId}`,
      );
      console.log(`Transazioni user ${userId}: ${response.data.length}`);
      return response.data;
    } catch (error) {
      console.error(` Get transactions error:`, error.message);
      return [];
    }
  }

  async getReferralTree(): Promise<any> {
    if (!this.authToken) {
      throw new HttpException(
        'Devi fare login prima di chiamare questa API',
        HttpStatus.UNAUTHORIZED,
      );
    }

    try {
      console.log('\n GET REFERRAL TREE');
      console.log('Usando token JWT:', this.authToken.substring(0, 50) + '...');

      const response = await axios.get(`${this.baseUrl}/referral/tree`, {
        headers: {
          authorization: `Bearer ${this.authToken}`,
          'content-type': 'application/json',
        },
      });

      console.log(' Referral Tree recuperato!');
      console.log('Totale nodi:', response.data.nodes?.length || 0);

      return response.data;
    } catch (error) {
      console.error(' Errore:', error.response?.data);
      throw new HttpException(
        'Errore nel recupero del referral tree',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getActiveContracts(userId: number): Promise<ActiveContractResponse> {
    if (!this.authToken) {
      throw new HttpException('Devi fare login prima', HttpStatus.UNAUTHORIZED);
    }

    try {
      console.log('\n GET ACTIVE CONTRACTS');
      console.log('UserID:', userId);

      const response = await axios.get<ActiveContractResponse>(
        `${this.baseUrl}/contract/active-contract/${userId}`,
        {
          headers: {
            authorization: `Bearer ${this.authToken}`,
            'content-type': 'application/json',
          },
        },
      );

      // if (userId === 10096) {
      //   console.log(' MOCK: prova37 ha 3 contratti per sbloccare Builder');
      //   return {
      //     ...response.data,
      //     totalContracts: 3, // ← 2 + 1 mock
      //     domesticContracts: 3,
      //   };
      // }

      console.log('Contratti attivi recuperati!');
      console.log('Total Contracts:', response.data.totalContracts);

      return response.data;
    } catch (error) {
      console.error(' Errore:', error.response?.data);
      throw new HttpException(
        'Errore nel recupero dei contratti attivi',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  getToken(): string | null {
    return this.authToken;
  }

  async checkIfTransactionExists(
    userId: number,
    fromUserId: number,
    level: number,
    contradId: number,
  ): Promise<boolean> {
    try {
      const transactions = await this.getUserTransaction(userId);

      const exists = transactions.some(
        (t) =>
          t.fromUserId === fromUserId &&
          t.level === level &&
          t.contractId === contradId,
      );

      console.log(
        `   ${exists ? ' Esiste' : ' Non esiste'}: fromUser ${fromUserId}, level ${level}, contractId ${contradId}`,
      );

      return exists;
    } catch (error) {
      console.error('Errore checkIfTransactionExists:', error.message);
      return false;
    }
  }

  async getPendingTransaction(
    userId: number,
    fromUserId: number,
    level: number,
    contractId: number,
  ): Promise<any | null> {
    try {
      const transaction = await this.getUserTransaction(userId);

      const pending = transaction.find(
        (t) =>
          t.fromUserId === fromUserId &&
          t.level === level &&
          t.contractId === contractId &&
          t.available === 0,
      );

      return pending || null;
    } catch (error) {
      console.error('Errore get pending:', error.message);
      return null;
    }
  }

  async saveTransaction(
    userId: number,
    fromUserId: number,
    level: number,
    quantity: number,
    available: boolean,
    contractId: number,
  ): Promise<boolean> {
    console.log('\n POST /wallet/transaction');
    console.log('URL:', `${this.walletApiUrl}/transaction`);
    console.log('Body:', {
      userId,
      fromUserId,
      level,
      quantity,
      available,
      contractId,
    });
    try {
      await axios.post(`${this.walletApiUrl}/transaction`, {
        userId,
        fromUserId,
        level,
        quantity,
        available,
        contractId,
      });

      console.log(
        ` Transazione salvata: €${quantity} ${available ? 'AVAILABLE' : 'PENDING'}`,
      );
      return true;
    } catch (error) {
      console.error(
        '   Errore save transaction:',
        error.response?.data || error.message,
      );
      return false;
    }
  }

  async updateTransactionToAvailable(transactionId: number): Promise<boolean> {
    console.log('dentro Update');
    try {
      const response = await axios.patch(
        `${this.walletApiUrl}/transaction/${transactionId}/availability`,
        {
          available: 1,
        },
      );

      console.log(` Transazione ${transactionId} → AVAILABLE`);
      return response.status === 200;
    } catch (error) {
      console.error(
        '   Errore update transaction:',
        error.response?.data || error.message,
      );
      return false;
    }
  }
  getDaysSince(dateString: string): number {
    try {
      const date = new Date(dateString.replace(' ', 'T'));
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      return Math.floor(diffMs / (1000 * 60 * 60 * 24));
    } catch (error) {
      console.error('Errore getDaysSince:', error.message);
      return 999;
    }
  }

  //meto che simula il ritorno della bolletta pagata
  async getInvoiceHistory(
    userId: number,
    contractId: number,
  ): Promise<InvoiceHistoryResponse> {
    // 🎭 MOCK - Rimuovere quando backend implementa
    console.log(
      `🎭 MOCK getInvoiceHistory: user=${userId}, contract=${contractId}`,
    );

    const mockData: Record<string, InvoiceHistoryResponse> = {
      // Root user
      '10202-420': {
        userId: 10202,
        contractId: 420,
        lastInvoicePaid: false,
        consecutivePaidInvoices: 3,
      },
      '10202-421': {
        userId: 10202,
        contractId: 421,
        lastInvoicePaid: true,
        consecutivePaidInvoices: 5,
      },
      '10202-422': {
        userId: 10202,
        contractId: 422,
        lastInvoicePaid: true,
        consecutivePaidInvoices: 15,
      },
      '10202-423': {
        userId: 10202,
        contractId: 423,
        lastInvoicePaid: true,
        consecutivePaidInvoices: 27,
      },

      // Network user 10203
      '10203-500': {
        userId: 10203,
        contractId: 500,
        lastInvoicePaid: false,
        consecutivePaidInvoices: 8,
      },
      '10203-501': {
        userId: 10203,
        contractId: 501,
        lastInvoicePaid: true,
        consecutivePaidInvoices: 14,
      },
    };

    const key = `${userId}-${contractId}`;

    // Cerca nei dati mock, oppure usa default
    const result = mockData[key] || {
      userId,
      contractId,
      lastInvoicePaid: true,
      consecutivePaidInvoices: 6,
    };

    return result;
  }
}
