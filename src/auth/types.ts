export interface StoredTokens {
  access_token: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  /** Unix ms when access_token expires */
  expires_at?: number;
  issuer?: string;
  client_id?: string;
  org?: string;
  project?: string;
  scope?: string;
}

export interface BotzConfig {
  issuer?: string;
  org?: string;
  project?: string;
  output?: 'text' | 'json';
}

export interface UserInfo {
  sub?: string;
  email?: string;
  name?: string;
  preferred_username?: string;
  org?: string;
  project?: string;
  provider?: string;
  sites?: string[];
  [key: string]: unknown;
}