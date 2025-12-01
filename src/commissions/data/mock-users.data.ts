export interface MockUser {
  id: string;
  cod_u: number; // ✅ Cambiato da string a number!
  email: string;
  referredBy: string | null;
  isActive: boolean;
  firstContractDate: string | null;
  nome: string;
  cognome: string;
  username: string;
  dataRegistrazione: string; // ✅ Cambiato da dataregistrazione a dataRegistrazione!
  propicLink?: string;
  hasSignedContract?: boolean;
}

export const MOCK_USERS_DB: Record<string, MockUser> = {
  // ==========================================
  // SCENARIO 1: CATENA COMPLETA (6 livelli)
  // Antonio → Marco → Anna → Luigi → Sara → Paolo → Francesca
  // ==========================================

  'antonio-id': {
    id: 'antonio-id',
    cod_u: 8584,
    email: 'antonio@benergy.com',
    referredBy: null,
    isActive: true,
    firstContractDate: '2024-11-15',
    nome: 'Antonio',
    cognome: 'Rossi',
    username: 'antonio',
    dataRegistrazione: '2024-11-01',
    hasSignedContract: true,
  },

  'marco-id': {
    id: 'marco-id',
    cod_u: 8585,
    email: 'marco@benergy.com',
    referredBy: 'antonio-id',
    isActive: true,
    firstContractDate: '2024-12-01',
    nome: 'Marco',
    cognome: 'Russo',
    username: 'marco',
    dataRegistrazione: '2024-11-25',
    hasSignedContract: true,
  },

  'anna-id': {
    id: 'anna-id',
    cod_u: 8586,
    email: 'anna@benergy.com',
    referredBy: 'marco-id',
    isActive: true,
    firstContractDate: '2024-12-20',
    nome: 'Anna',
    cognome: 'Costa',
    username: 'anna',
    dataRegistrazione: '2024-12-10',
    hasSignedContract: true,
  },

  'luigi-id': {
    id: 'luigi-id',
    cod_u: 8587,
    email: 'luigi@benergy.com',
    referredBy: 'anna-id',
    isActive: true,
    firstContractDate: '2025-01-10',
    nome: 'Luigi',
    cognome: 'Neri',
    username: 'luigi',
    dataRegistrazione: '2024-12-28',
    hasSignedContract: false,
  },

  'sara-id': {
    id: 'sara-id',
    cod_u: 8588,
    email: 'sara@benergy.com',
    referredBy: 'antonio-id',
    isActive: true,
    firstContractDate: '2025-01-15',
    nome: 'Sara',
    cognome: 'Verdi',
    username: 'sara',
    dataRegistrazione: '2025-01-01',
    hasSignedContract: true,
  },

  'paolo-id': {
    id: 'paolo-id',
    cod_u: 8589,
    email: 'paolo@benergy.com',
    referredBy: 'antonio-id',
    isActive: true,
    firstContractDate: '2025-01-20',
    nome: 'Paolo',
    cognome: 'Bianchi',
    username: 'paolo',
    dataRegistrazione: '2025-01-05',
    hasSignedContract: true,
  },

  'francesca-id': {
    id: 'francesca-id',
    cod_u: 8590,
    email: 'francesca@benergy.com',
    referredBy: 'anna-id',
    isActive: true,
    firstContractDate: '2025-01-25',
    nome: 'Francesca',
    cognome: 'Rossi',
    username: 'francesca',
    dataRegistrazione: '2025-01-10',
    hasSignedContract: true,
  },

  'roberto-id': {
    id: 'roberto-id',
    cod_u: 8591,
    email: 'roberto@benergy.com',
    referredBy: 'antonio-id',
    isActive: true,
    firstContractDate: '2025-02-01',
    nome: 'Roberto',
    cognome: 'Galli',
    username: 'roberto',
    dataRegistrazione: '2025-01-20',
    hasSignedContract: true,
  },

  'silvia-id': {
    id: 'silvia-id',
    cod_u: 8592,
    email: 'silvia@benergy.com',
    referredBy: 'antonio-id',
    isActive: true,
    firstContractDate: '2025-02-10',
    nome: 'Silvia',
    cognome: 'Fontana',
    username: 'silvia',
    dataRegistrazione: '2025-01-25',
    hasSignedContract: true,
  },

  // ==========================================
  // SCENARIO 2: CATENA CORTA (2 livelli)
  // Giovanni → Mario → Luca
  // ==========================================

  'giovanni-id': {
    id: 'giovanni-id',
    cod_u: 9969,
    email: 'giovanni@benergy.com',
    referredBy: null,
    isActive: true,
    firstContractDate: '2024-12-10',
    nome: 'Giovanni',
    cognome: 'De Luca',
    username: 'giovanni',
    dataRegistrazione: '2024-11-30',
    hasSignedContract: true,
  },

  'mario-id': {
    id: 'mario-id',
    cod_u: 9970,
    email: 'mario@benergy.com',
    referredBy: 'giovanni-id',
    isActive: true,
    firstContractDate: '2025-01-05',
    nome: 'Mario',
    cognome: 'Greco',
    username: 'mario',
    dataRegistrazione: '2024-12-20',
    hasSignedContract: true,
  },

  'luca-id': {
    id: 'luca-id',
    cod_u: 9971,
    email: 'luca@benergy.com',
    referredBy: 'mario-id',
    isActive: true,
    firstContractDate: null,
    nome: 'Luca',
    cognome: 'Marini',
    username: 'luca',
    dataRegistrazione: '2025-01-30',
    hasSignedContract: true,
  },

  // ==========================================
  // SCENARIO 3: CON UTENTE DISABILITATO
  // Sofia → Matteo (DISABILITATO) → Elena
  // ==========================================

  'sofia-id': {
    id: 'sofia-id',
    cod_u: 9972,
    email: 'sofia@benergy.com',
    referredBy: null,
    isActive: true,
    firstContractDate: '2024-11-20',
    nome: 'Sofia',
    cognome: 'Martini',
    username: 'sofia',
    dataRegistrazione: '2024-11-05',
    hasSignedContract: true,
  },

  'matteo-id': {
    id: 'matteo-id',
    cod_u: 9973,
    email: 'matteo@benergy.com',
    referredBy: 'sofia-id',
    isActive: false,
    firstContractDate: null,
    nome: 'Matteo',
    cognome: 'Lombardi',
    username: 'matteo',
    dataRegistrazione: '2024-12-15',
    hasSignedContract: true,
  },

  'elena-id': {
    id: 'elena-id',
    cod_u: 9974,
    email: 'elena@benergy.com',
    referredBy: 'matteo-id',
    isActive: true,
    firstContractDate: '2025-02-01',
    nome: 'Elena',
    cognome: 'Ferrari',
    username: 'elena',
    dataRegistrazione: '2025-01-15',
    hasSignedContract: true,
  },

  // ==========================================
  // SCENARIO 4: UTENTE SENZA CONTRATTO (ma attivo)
  // Chiara → Davide → Elisa (no contratto)
  // ==========================================

  'chiara-id': {
    id: 'chiara-id',
    cod_u: 9975,
    email: 'chiara@benergy.com',
    referredBy: null,
    isActive: true,
    firstContractDate: '2024-12-05',
    nome: 'Chiara',
    cognome: 'Giordano',
    username: 'chiara',
    dataRegistrazione: '2024-11-25',
    hasSignedContract: true,
  },

  'davide-id': {
    id: 'davide-id',
    cod_u: 9976,
    email: 'davide@benergy.com',
    referredBy: 'chiara-id',
    isActive: true,
    firstContractDate: '2025-01-12',
    nome: 'Davide',
    cognome: 'Barbieri',
    username: 'davide',
    dataRegistrazione: '2024-12-29',
    hasSignedContract: true,
  },

  'elisa-id': {
    id: 'elisa-id',
    cod_u: 9977,
    email: 'elisa@benergy.com',
    referredBy: 'davide-id',
    isActive: true,
    firstContractDate: null,
    nome: 'Elisa',
    cognome: 'Moretti',
    username: 'elisa',
    dataRegistrazione: '2025-01-22',
    hasSignedContract: true,
  },
};

/**
 * Helper: Stampa tutti gli utenti
 */
export function printAllUsers(): void {
  console.log('\n' + '='.repeat(70));
  console.log('📋 DATABASE UTENTI MOCK BENERGY');
  console.log('='.repeat(70));
  console.log(`\nTotale utenti: ${Object.keys(MOCK_USERS_DB).length}\n`);

  Object.values(MOCK_USERS_DB).forEach((user) => {
    const status = user.isActive ? '✅' : '❌';
    const contract = user.firstContractDate ? '📄' : '⚠️ ';
    const signed = user.hasSignedContract ? '✍️ ' : '❌';
    const ref = user.referredBy
      ? `← ${MOCK_USERS_DB[user.referredBy]?.email || 'unknown'}`
      : '👑 (TOP LEVEL)';

    console.log(
      `${status} ${contract} ${signed} [${user.cod_u}] ${user.email.padEnd(30)} ${ref}`,
    );
  });

  console.log('\n' + '='.repeat(70) + '\n');
}
