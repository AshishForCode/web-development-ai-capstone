"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { useRouter } from "next/navigation";
import { api, clearSession, getSessionToken, saveSession, type User } from "@/lib/api";

interface SessionContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const handleClear = () => {
      if (active) setUser(null);
    };
    window.addEventListener("aster:session-cleared", handleClear);

    if (!getSessionToken()) {
      setLoading(false);
    } else {
      api.get<{ user: User }>("/auth/me")
        .then(({ user: currentUser }) => {
          if (active) setUser(currentUser);
        })
        .catch(() => {
          if (active) setUser(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
      window.removeEventListener("aster:session-cleared", handleClear);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.post<{ user: User; token: string }>("/auth/login", { email, password });
    saveSession(result.token);
    setUser(result.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const result = await api.post<{ user: User; token: string }>("/auth/register", {
      name,
      email,
      password
    });
    saveSession(result.token);
    setUser(result.user);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    router.replace("/");
  }, [router]);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used within SessionProvider.");
  return context;
}
