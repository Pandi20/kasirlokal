import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type UserAccount, hashPassword } from '@/lib/db';

const STORAGE_KEY = 'kasirgratisan-current-user-id';

interface AuthContextValue {
  currentUser: UserAccount | null | undefined;
  login: (id: number, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<number | null>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    const parsed = Number(stored);
    return Number.isFinite(parsed) ? parsed : null;
  });

  const currentUser = useLiveQuery(
    () => (userId ? db.users.get(userId) : null),
    [userId],
  );

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = Number(stored);
      if (Number.isFinite(parsed) && parsed !== userId) {
        setUserId(parsed);
      }
    }
  }, [userId]);

  const login = async (id: number, password: string): Promise<boolean> => {
    const user = await db.users.get(id);
    if (!user) return false;

    const hashedInput = await hashPassword(password);
    if (hashedInput !== user.passwordHash) return false;

    localStorage.setItem(STORAGE_KEY, String(id));
    setUserId(id);
    return true;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUserId(null);
  };

  const value = useMemo(
    () => ({ currentUser, login, logout }),
    [currentUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
