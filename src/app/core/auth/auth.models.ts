// The same shapes as the Java records of the tracking backend (auth/dto)

export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}
