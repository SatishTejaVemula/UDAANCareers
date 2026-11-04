
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { apiRequest } from "../services/api";

const AuthContext = createContext(null);

const TOKEN_KEY = "udaan_access_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY)
  );

  const [loading, setLoading] = useState(true);

  // ============================================================
  // RESTORE AND VALIDATE AUTHENTICATED SESSION
  // ============================================================

  const restoreSession = useCallback(async (accessToken) => {
    try {
      const response = await apiRequest("/auth/me", {
        token: accessToken,
      });

      if (!response?.success || !response?.user) {
        throw new Error("Invalid authentication session.");
      }

      const currentUser = response.user;

      // Ensure the required user information is available.
      if (!currentUser.id || !currentUser.role) {
        throw new Error("Incomplete user information received.");
      }

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      console.error("Session restoration failed:", error);

      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setUser(null);

      return null;
    }
  }, []);

  // ============================================================
  // INITIALIZE AUTHENTICATION ON APPLICATION LOAD
  // ============================================================

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      const savedToken = localStorage.getItem(TOKEN_KEY);

      if (!savedToken) {
        if (mounted) {
          setLoading(false);
        }

        return;
      }

      try {
        const response = await apiRequest("/auth/me", {
          token: savedToken,
        });

        if (!response?.success || !response?.user) {
          throw new Error("Invalid authentication session.");
        }

        if (!response.user.id || !response.user.role) {
          throw new Error("Incomplete user information received.");
        }

        if (mounted) {
          setToken(savedToken);
          setUser(response.user);
        }
      } catch (error) {
        console.error("Unable to restore session:", error);

        localStorage.removeItem(TOKEN_KEY);

        if (mounted) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  // ============================================================
  // LOGIN
  // ============================================================

  const login = useCallback(async (loginResponse) => {
    const accessToken = loginResponse?.data?.token;
    const loginUser = loginResponse?.data?.user;

    if (!accessToken || !loginUser) {
      throw new Error("Invalid login response from server.");
    }

    // Save the access token.
    localStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);

    // Retrieve the latest user information from the database.
    const currentUser = await restoreSession(accessToken);

    if (!currentUser) {
      throw new Error("Unable to establish your login session.");
    }

    return currentUser;
  }, [restoreSession]);

  // ============================================================
  // LOGOUT
  // ============================================================

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);

    setToken(null);
    setUser(null);
  }, []);

  // ============================================================
  // AUTHENTICATION CONTEXT VALUES
  // ============================================================

  const value = {
    user,
    token,
    loading,

    isAuthenticated: Boolean(user && token),

    // User information shortcuts.
    fullName: user?.full_name || "",
    email: user?.email || "",
    role: user?.role || "",

    login,
    logout,
    restoreSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ============================================================
// CUSTOM AUTHENTICATION HOOK
// ============================================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}
