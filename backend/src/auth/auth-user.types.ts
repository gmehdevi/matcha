export interface AuthUser {
    authUserId: number;
    email: string;
  }
  
  declare global {
    namespace Express {
      interface User extends AuthUser {}
    }
  }