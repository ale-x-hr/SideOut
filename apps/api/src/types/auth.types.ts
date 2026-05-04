export interface LoginData {
  email_or_username: string;
  password: string;
}

export interface CompleteSignupProfile {
  first_name: string;
  last_name: string;
  username: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface AuthResponse {
  success: boolean;
  session: {
    access_token: string;
    refresh_token: string;
    expires_at?: number;
    [key: string]: any;
  } | null;
}

export interface UserResponse {
  id: string;
  email?: string;
  [key: string]: any;
}
