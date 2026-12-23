export type User = {
  id: string;
  name: string;
  phone: string;
  email?: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type RequestOtpResponse = { expiresInSec: number; resendAfterSec: number };
export type VerifyOtpResponse = AuthTokens & { user: User };
export type RefreshResponse = { token: string };
