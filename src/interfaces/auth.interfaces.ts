export interface LoginResponse {
  token: string;
  refreshToken: string;
  id_utente: number;
  host: string;
  redirect_url: string | null;
  save_session: number;
  tenantId: string | null;
  goTo2FA: boolean;
}


export interface LoginRequest {
  username: string;
  password: string;
  code2FA: string | null;
  pixelRatio: number;
  referralCode: string | null;
}