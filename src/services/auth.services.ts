// src/services/auth.service.ts
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';
import { LoginResponse } from '../interfaces/auth.interfaces';
import { ActiveContractResponse } from 'src/interfaces/contract.interfaces';

@Injectable()
export class AuthService {
  private readonly baseUrl = 'https://test.loonar.it:8105';
  private readonly apiToken = '8F39D289C2D21ABA1D95845FF5F26BE1';
  private authToken: string | null = null;
  private readonly walletApiUrl = 'http://test.loonar.it:7018/wallet';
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

      console.log('Contratti attivi recuperati!');
      console.log('Total Contracts:', response.data.totalContracts);
      console.log('Offer Type:', response.data.offerType);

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
    available: boolean,
  ): Promise<boolean> {
    if (!this.USE_WALLET_CHECKS) {
      return false;
    }

    try {
      const response = await axios.get(
        `${this.walletApiUrl}/transaction/find`,
        {
          params: { userId, fromUserId, level, available },
        },
      );

      return !!response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        return false;
      }
      console.error('Errore check transaction:', error.message);
      return false;
    }
  }

  async getPendingTransaction(
    userId: number,
    fromUserId: number,
    level: number,
  ): Promise<any | null> {
    try {
      if (!this.USE_WALLET_CHECKS) {
        return false;
      }

      const response = await axios.get(
        `${this.walletApiUrl}/transaction/find`,
        {
          params: {
            userId,
            fromUserId,
            level,
            available: false, // Cerca pending
          },
        },
      );

      return response.data || null;
    } catch (error) {
      if (error.response?.status === 404) {
        return null; // Non trovato
      }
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
  ): Promise<boolean> {
    console.log('\n POST /wallet/transaction');
    console.log('URL:', `${this.walletApiUrl}/transaction`);
    console.log('Body:', {
      userId,
      fromUserId,
      level,
      quantity,
      available,
    });
    try {
      await axios.post(`${this.walletApiUrl}/transaction`, {
        userId,
        fromUserId,
        level,
        quantity,
        available,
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
    if (!this.USE_WALLET_CHECKS) {
      return false;
    }

    try {
      await axios.put(`${this.walletApiUrl}/transaction/${transactionId}`, {
        available: true,
      });

      console.log(` Transazione ${transactionId} → AVAILABLE`);
      return true;
    } catch (error) {
      console.error(
        '   Errore update transaction:',
        error.response?.data || error.message,
      );
      return false;
    }
  }
  getDaysSince(date: Date): number {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return diffDays;
  }
}
