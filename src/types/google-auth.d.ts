declare module 'google-auth-library' {
  export class OAuth2Client {
    constructor(
      clientId?: string,
      clientSecret?: string,
      redirectUri?: string
    );
    
    setCredentials(credentials: Credentials): void;
    getAccessToken(): Promise<{ token: string; res: any }>;
    refreshAccessToken(): Promise<{ credentials: Credentials }>;
    getTokenInfo(accessToken: string): Promise<any>;
  }

  export interface Credentials {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    token_type?: string;
    id_token?: string;
    expiry_date?: number;
  }
}

declare module 'google-auth-library/build/src/auth/credentials' {
  export interface Credentials {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    token_type?: string;
    id_token?: string;
    expiry_date?: number;
  }
}