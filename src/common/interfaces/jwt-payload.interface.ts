export interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  type?: 'access' | 'refresh';
  /** Currently active role for multi-role users (e.g. CANDIDATE vs COMPANY_ADMIN). */
  activeRole?: string | null;
}
