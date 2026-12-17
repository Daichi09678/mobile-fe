export interface User {
  id: string;
  roleId?: number | null;
  name: string;
  email: string;
  createdAt: string;
  avatarUrl?: string | null;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface AuthResponse {
  user: User;
  tokens: TokenResponse;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const ROLE_ID = {
  SUPER_ADMIN: 1,
  ADMIN: 2,
  ORGANIZER: 3,
  USER: 4,
  STAFF: 5,
} as const;
