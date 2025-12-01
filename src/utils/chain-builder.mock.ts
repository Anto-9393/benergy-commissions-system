/* eslint-disable prettier/prettier */
import strict from "assert/strict";
import { MockUser } from "../commissions/data/mock-users.data";

export class ChainBuilderMock {
  private readonly MAX_LEVELS = 6;

  constructor(private mockUser: Record<string, MockUser>) {}

  buildChain(userId: string): string[] {
    console.log(`\n🌳 Costruisco catena per: ${userId}`);
    console.log('─'.repeat(70));

    const chain: string[] = [];
    let currentUserId = userId;
    let level = 0;

    while (level < this.MAX_LEVELS) {
      console.log(`\n📍 LIVELLO ${level}:`);

      const currentUser = this.mockUser[currentUserId];

      if (!currentUser) {
        console.log('utente non trovato:${currentUserId}');
        break;
      }

      console.log(` Utente: ${currentUser.email}`);
      console.log(`Active: ${currentUser.isActive ? 'true' : 'false'}`);
      console.log(
        `Contratto: ${currentUser.firstContractDate ? 'true' : 'false'}`,
      );
      console.log(`   ReferredBy: ${currentUser.referredBy || 'null'}`);

      const referrerId = currentUser.referredBy;

      if (!referrerId) {
        console.log('referrer non trovato');
        break;
      }

      const referrer = this.mockUser[referrerId];

      if (!referrer.isActive) {
        console.log('Account Disabilitato');
      }

      chain.push(referrerId);
      console.log(`   ✅ Aggiunto alla catena come Level ${level}`);

      currentUserId = referrerId;
      level++;
    }

    console.log('\n' + '─'.repeat(70));
    console.log(`✅ Catena completata: ${chain.length} livelli\n`);

    return chain;
  }

  printChain(userId: string): void {
    const user = this.mockUser[userId];

    console.log('\n' + '='.repeat(70));
    console.log('🎯 VISUALIZZAZIONE CATENA REFERRAL');
    console.log('='.repeat(70));
    console.log(`\nPunto di partenza: ${user?.email || userId} (sottoscrive)`);
      
      const chain = this.buildChain(userId);

       if (chain.length === 0) {
         console.log('\n  Nessun referrer nella catena!');
         console.log('Motivo possibile:');
         console.log('  - Utente top level (nessun referrer)');
         console.log('  - Referrer disabilitato');
         console.log('');
         return;
      }
      
      console.log('\n💰 CHI RICEVE COMMISSIONI:\n');
      
      chain.forEach((refId, index) => {
      const ref = this.mockUser[refId];
      const contract = ref.firstContractDate ? ' Ha contratto' : ' NO contratto';
      
      console.log(`Level ${index}: ${ref.email}`);
      console.log(`   ${contract}`);
      console.log(`   Può ricevere: ${ref.firstContractDate ? ' SÌ' : ' NO (verrà SKIPPATO)'}`);
      console.log('');
    });
    
    console.log('='.repeat(70) + '\n');
  }
      


  }
