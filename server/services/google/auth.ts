/**
 * Google OAuth2 Authentication Service
 */

export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface TokenData {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  scope: string;
}

export interface GoogleAuthConfig {
  credentials: GoogleCredentials;
  scopes: string[];
}

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export class GoogleAuthService {
  private credentials: GoogleCredentials;
  private scopes: string[];

  constructor(config: GoogleAuthConfig) {
    this.credentials = config.credentials;
    this.scopes = config.scopes;
  }

  /**
   * Genera la URL de autorización OAuth2
   */
  getAuthUrl(state?: string): string {
    const params = new URLSearchParams({
      client_id: this.credentials.clientId,
      redirect_uri: this.credentials.redirectUri,
      response_type: "code",
      scope: this.scopes.join(" "),
      access_type: "offline",
      prompt: "consent",
    });

    if (state) {
      params.set("state", state);
    }

    return `${GOOGLE_AUTH_URL}?${params.toString()}`;
  }

  /**
   * Intercambia el código de autorización por tokens
   */
  async exchangeCode(code: string): Promise<TokenData> {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        redirect_uri: this.credentials.redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to exchange code: ${error}`);
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
      scope: data.scope,
    };
  }

  /**
   * Refresca el access token usando el refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<TokenData> {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to refresh token: ${error}`);
    }

    const data = await response.json();

    return {
      accessToken: data.access_token,
      refreshToken: refreshToken, // El refresh token no cambia
      expiresAt: new Date(Date.now() + data.expires_in * 1000),
      scope: data.scope,
    };
  }

  /**
   * Revoca un token
   */
  async revokeToken(token: string): Promise<void> {
    const response = await fetch(
      `https://oauth2.googleapis.com/revoke?token=${token}`,
      { method: "POST" }
    );

    if (!response.ok) {
      throw new Error("Failed to revoke token");
    }
  }

  /**
   * Verifica si el token está expirado
   */
  isTokenExpired(tokenData: TokenData): boolean {
    return new Date() >= tokenData.expiresAt;
  }

  /**
   * Obtiene un token válido, refrescándolo si es necesario
   */
  async getValidToken(tokenData: TokenData): Promise<TokenData> {
    if (!this.isTokenExpired(tokenData)) {
      return tokenData;
    }

    return this.refreshAccessToken(tokenData.refreshToken);
  }
}

// Scopes comunes para las diferentes APIs
export const GOOGLE_SCOPES = {
  ADS: [
    "https://www.googleapis.com/auth/adwords",
  ],
  SEARCH_CONSOLE: [
    "https://www.googleapis.com/auth/webmasters.readonly",
    "https://www.googleapis.com/auth/webmasters",
  ],
  ANALYTICS: [
    "https://www.googleapis.com/auth/analytics.readonly",
    "https://www.googleapis.com/auth/analytics",
  ],
  ALL: [
    "https://www.googleapis.com/auth/adwords",
    "https://www.googleapis.com/auth/webmasters.readonly",
    "https://www.googleapis.com/auth/analytics.readonly",
  ],
};
