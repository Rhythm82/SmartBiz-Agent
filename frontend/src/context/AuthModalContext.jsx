import { createContext, useContext, useEffect, useState } from "react";

const AuthModalContext = createContext(null);

export default function AuthModalProvider({ children }) {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signup"); // 👈 NEW
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const jwt = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (jwt && userData) {
      setToken(jwt);
      setUser(JSON.parse(userData));
    }
  }, []);

  const openSignup = () => {
    setAuthMode("signup");
    setIsAuthOpen(true);
  };

  const openLogin = () => {
    setAuthMode("login");
    setIsAuthOpen(true);
  };

  const closeAuth = () => setIsAuthOpen(false);

  const login = (jwtToken, userData) => {
    localStorage.setItem("token", jwtToken);
    localStorage.setItem("user", JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
    closeAuth();
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthModalContext.Provider
      value={{
        isAuthOpen,
        authMode,
        openSignup,
        openLogin,
        closeAuth,
        login,
        logout,
        token,
        user,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </AuthModalContext.Provider>
  );
}

export const useAuthModal = () => useContext(AuthModalContext);
