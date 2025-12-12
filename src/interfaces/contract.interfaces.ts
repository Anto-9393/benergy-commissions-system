export enum ContractTypeId {
  EcoZero = 1,
  BEnergySmart = 2,
}

export enum SupplyType {
  Domestic = 0,
  Business = 1,
}

export interface ActiveContractResponse {
  totalContracts: any;
  userId: number;
  contracts: ContractDetail[];
  supplyType: ContractTypeId;
  totalActiveContracts: number;
  totalNotActiveContracts: number;
  totalActiveBusinessContracts: number;
  totalActiveDomesticContracts: number;
  totalNotActiveBusinessContracts: number;
  totalNotActiveDomesticContracts: number;
}

export interface ContractDetail {
  id: number;
  paid: number | null;
  type: SupplyType;
  isActive: number;
  supplyType?: number;
}

export interface ContractCommission {
  contractId: number;
  userId: number;
  amount: number;
  isAvailable: boolean;
  depth: number;
}
