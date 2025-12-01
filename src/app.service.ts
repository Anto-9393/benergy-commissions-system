;
import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class AppService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async getReferralTreeFromExternalApi(userId: string): Promise<any> {
    const apiUrl = 'https://c432e822-2d97-4081-b49e-cc4a9247fb8e.mock.pstmn.io';

    if (!apiUrl) {
      console.log('Non Configurato file .env', apiUrl);
    } 

    try {
        console.log(`🔌 Chiamata: ${apiUrl}/api/referrals/${userId}/tree`);

      const response = await firstValueFrom(
        this.httpService.get(`${apiUrl}/api/referrals/${userId}/tree`),
      );
 
      console.log(`Ricevuti ${response.data.nodes?.length || 0} nodi`);
       return response.data;
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Errore sconosciuto';
      throw new Error(`Errore nella chiamata API: ${errorMessage}`);
    }
  }
}
