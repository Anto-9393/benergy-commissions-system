export interface BenergyWallet {
  user_id: number;
  balance_available: number;
  balance_pending: number;
  balance: number;
  currency: string;
  last_updated: Date;
}

export interface WalletBalanceResponse {
  balance: number;
  currency: string;
  available_for_withdrawal: number;
  pending_commissions: number;
}

export enum TransactionType {
  COMMISSION_EARNED = 'COMMISSION_EARNED',
  CASH_WITHDRAWAL = 'CASH_WITHDRAWAL',
  BOLLETTA_PAYMENT = 'BOLLETTA_PAYMENT',
}

export enum ConguaglioStatus {
  PENDING_MEMBER_APPROVAL = 'PENDING_MEMBER_APPROVAL',
  PENDING_ADMIN_APPROVAL = 'PENDING_ADMIN_APPROVAL',
  ACTIVE = 'ACTIVE',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export interface Transaction {
  id: number;
  user_id: number;
  type: TransactionType;
  amount: number;
  balance_before: number;
  balance_after: number;
  status: TransactionStatus;
  description?: string;
  metadata?: Record<string, any>;
  created_at: Date;
}

export interface ConguaglioFamiliare {
  id: number;
  cliente_user_id: number;
  membro_user_id: number; // Prop dei BC
  status: ConguaglioStatus;
  requested_at: Date;
  approved_by_member_at?: Date;
  approved_by_admin_at?: Date;
  activated_at?: Date;
  notes?: string;
}

export interface PayBollettaConguaglioResponse {
  success: boolean;
  bolletta_id: string;
  bolletta_amount: number;
  bc_used: number;
  remaining_amount: number;
  paid_by_user_id: number;
  cliente_user_id: number;
  new_balance_membro: number;
}

export interface ActivateConguaglio {
  cliente_user_id: number;
  membro_user_id: number;
  notes?: string;
}

export interface ProcessBolletta {
  cliente_user_id: number;
  bolletta_amount: number;
  bolletta_id: string;
}

export interface PayBollettaResponse {
  success: boolean;
  bolletta_id: string;
  bolletta_amount: number;
  bc_used: number;
  remaining_amount: number;
  new_balance: number;
}


export interface ProcessBollettaResponse {
  success: boolean;
  bolletta_id: string;
  bolletta_amount: string;
  bc_used: number;
  remaining_amount: number;
  paid_by_user_id: number;
  is_conguaglio_familiare: boolean;
}

//Pending

export interface PendingCommission {
  userId: number;
  fromUserId: number;
  level: number;
  amount: number;
  erogateAt: Date;
}
