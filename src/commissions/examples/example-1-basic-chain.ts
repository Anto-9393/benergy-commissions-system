// src/commissions/examples/example-1-basic-chain.ts

import { MOCK_USERS_DB, printAllUsers } from '../data/mock-users.data';
import { ChainBuilderMock } from '../../utils/chain-builder.mock';

console.log('🚀 ESEMPIO 1: COSTRUZIONE CATENA REFERRAL\n');

// Mostra tutti gli utenti disponibili
printAllUsers();

// Crea il builder
const builder = new ChainBuilderMock(MOCK_USERS_DB);

// ==========================================
// TEST 1: Catena completa (6 livelli)
// ==========================================
console.log('═'.repeat(70));
console.log('TEST 1: CATENA COMPLETA (6 LIVELLI)');
console.log('═'.repeat(70));
console.log('\n📖 SCENARIO:');
console.log('Giulia → Marco → Anna → Luigi → Sara → Paolo → Francesca');
console.log('🎯 Francesca sottoscrive!\n');

builder.printChain('francesca-id');

// ==========================================
// TEST 2: Catena corta (2 livelli)
// ==========================================
console.log('\n═'.repeat(70));
console.log('TEST 2: CATENA CORTA (2 LIVELLI)');
console.log('═'.repeat(70));
console.log('\n📖 SCENARIO:');
console.log('Giovanni → Mario → Luca');
console.log('🎯 Luca sottoscrive!\n');

builder.printChain('luca-id');

// ==========================================
// TEST 3: Referrer disabilitato
// ==========================================
console.log('\n═'.repeat(70));
console.log('TEST 3: REFERRER DISABILITATO');
console.log('═'.repeat(70));
console.log('\n📖 SCENARIO:');
console.log('Sofia → Matteo (❌ DISABILITATO) → Elena');
console.log('🎯 Elena sottoscrive!\n');

builder.printChain('elena-id');

// ==========================================
// TEST 4: Utente senza contratto (ma attivo)
// ==========================================
console.log('\n═'.repeat(70));
console.log('TEST 4: UTENTE SENZA CONTRATTO');
console.log('═'.repeat(70));
console.log('\n📖 SCENARIO:');
console.log('Chiara → Davide → Elisa (no contratto)');
console.log('🎯 Elisa sottoscrive!\n');

builder.printChain('elisa-id');

console.log('\n✅ TUTTI I TEST COMPLETATI!\n');
