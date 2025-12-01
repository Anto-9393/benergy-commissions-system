import { MockUser } from '../commissions/data/mock-users.data';

export interface ChainMember {
  level: number;
  user: MockUser;
  hasContract: boolean;
  canReceive: boolean;
}

export interface ChainResponse {
  user: MockUser | null;
  chain: ChainMember[];
}

export interface ChainIdsResponse {
  userId: string;
  chain: string[];
  length: number;
}
