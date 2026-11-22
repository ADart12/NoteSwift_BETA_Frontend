import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../api/axios";

const AuthContext = createContext();

// Public paths that never need an auth check on load.
// Add any future public pages here.
const PUBLIC_PATHS = ["/login", "/register", "/forgot-password", "/"];

const isPublicPath = (pathname) =>
  PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  // Start with loading=false on public pages so they render immediately.
  // On protected pages we start loading=true and resolve after /me.
  const [loading, setLoading] = useState(
    !isPublicPath(window.location.pathname)
  );

  /**
   * Fetch the current session user from the server.
   * Returns the user object or null.
   */
  const refreshUser = async () => {
    try {
      const res = await api.get("/auth/me", { withCredentials: true });
      const currentUser = res.data.user;
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      console.log(
        "❌ Auth check failed:",
        error.response?.data || error.message
      );
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    // Skip the /me call entirely on public pages — they don't need it on load.
    // ProtectedRoute handles the check when navigating to protected pages.
    if (isPublicPath(window.location.pathname)) {
      return;
    }

    // On protected pages (e.g. user refreshes /dashboard), restore session.
    const loadUser = async () => {
      await refreshUser();
      setLoading(false);
    };

    loadUser();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        setLoading,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);