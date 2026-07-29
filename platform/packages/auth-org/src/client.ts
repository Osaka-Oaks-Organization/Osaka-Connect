export interface AuthClient {
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}
