import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type User = { id: string; name: string; email: string };
type AuthValue = {
  user: User | null;
  token: string | null;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => localStorage.getItem("beepay_token"));
  const [user, setUser] = useState<User | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("beepay_user") ?? "null");
    } catch {
      return null;
    }
  });

  const value = useMemo<AuthValue>(() => ({
    user,
    token,
    signIn(nextToken, nextUser) {
      localStorage.setItem("beepay_token", nextToken);
      localStorage.setItem("beepay_user", JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
    },
    signOut() {
      localStorage.removeItem("beepay_token");
      localStorage.removeItem("beepay_user");
      setToken(null);
      setUser(null);
    },
  }), [token, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}

