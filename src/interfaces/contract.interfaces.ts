export enum ContractTypeId {
  'EcoZero' = 1,
  'BEnergySmart' = 2,
}

export interface ActiveContractResponse {
  totalContracts: number;
  offerType: ContractTypeId;
  businessContracts: number;
  domesticContracts: number;
}
