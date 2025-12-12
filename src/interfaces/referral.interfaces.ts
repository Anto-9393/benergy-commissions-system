import { ContractCommission } from './contract.interfaces';

export interface TreeData<T> {
  nodes: T[];
  leaves: number;
  levels: number;
}

export interface Referral {
  cod_u: number;
  parentId: number | null;
  depth: number;
  nome: string;
  cognome: string;
  nomeCompleto: string;
  email: string;
  username: string;
  dataRegistrazione: string;
  haveChildren: 0 | 1;
  propicLink: string;
  commissionEarned: number;
  commissionCurrencySymbol: string | null;
  commissionCurrencyPrecision: number | null;
  status?: string;

  hasContract?: boolean;
  isContractActive?: boolean;
  isInvoicePaid?: boolean;
  monthsActive?: number;
  continuityCommission: number;
}

export interface ReferralCommissions {
  level: number;
  users: number;
  earned: number;
  currencySymbol: string;
  currencyPrecision: number;
}

export interface ContinuityBonusData {
  nodes: Referral[];
  leaves: number;
  levels: number;
  commissions: ReferralCommissions[];
  monthlyTotal: number;
  yearlyProjection: number;
  currentMonth: number;
  maxMonths: number;
  totalPaid: number;
  totalPending: number;
  totalExpired: number;
  estimatedDirectContinuity?: number;
}

export interface InvoiceHistoryResponse {
  userId: number;
  contractId: number;
  lastInvoicePaid: boolean;
  consecutivePaidInvoices: number;
}

export type ReferralTreeData = TreeData<Referral> & {
  commissions: ReferralCommissions[];
  totalPending: number;
  estimatedDirectBonus?: number;
  grandTotal?: number;
  contractToSave: ContractCommission[];
};
