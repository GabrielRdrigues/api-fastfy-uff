export interface StoredRefreshToken {
  id: string;
  userId: string;
  expiresIn: Date;
  createdAt: Date;
}

export interface ITokenRepository {
  createRefreshToken(userId: string, token: string, expiresIn: Date): Promise<void>;
  findRefreshToken(token: string): Promise<StoredRefreshToken | undefined>;
  // false se o token já tinha sido usado
  deleteRefreshToken(token: string): Promise<boolean>;
  deleteRefreshTokenByUserId(userId: string): Promise<void>;
  invalidateToken(token: string, ttlInSeconds: number): Promise<void>;
  isTokenInvalidated(token: string): Promise<boolean>;
}
