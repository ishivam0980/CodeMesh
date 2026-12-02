import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api, { setAuthToken } from "../utils/api.js";

const AuthContext = createContext(null);

let globalRestorePromise = null;
const doRestoreSession = () => {
  if (!globalRestorePromise) {
    globalRestorePromise = api
      .post("/api/auth/refresh")
      .finally(() => {
        setTimeout(() => {
          globalRestorePromise = null;
        }, 1500);
      });
  }
  return globalRestorePromise;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(null);
  const [loading, setLoading] = useState(true);

  // Guest session stored in sessionStorage
  const [guestSession, setGuestSessionState] = useState(() => {
    try {
      const stored = sessionStorage.getItem("codemesh_guest_session");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const updateAccessToken = useCallback((token) => {
    setAccessTokenState(token);
    setAuthToken(token);
  }, []);

  const setGuestSession = useCallback((session) => {
    setGuestSessionState(session);
    if (session) {
      try {
        sessionStorage.setItem("codemesh_guest_session", JSON.stringify(session));
      } catch (e) {
        console.warn("Failed to save guest session to sessionStorage", e);
      }
    } else {
      sessionStorage.removeItem("codemesh_guest_session");
    }
  }, []);

  // Silent session restore on app load
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const response = await doRestoreSession();
        if (isMounted && response.data?.accessToken) {
          updateAccessToken(response.data.accessToken);
          setUser(response.data.user);
        }
      } catch (err) {
        // Not logged in or expired refresh token
        if (isMounted) {
          updateAccessToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, [updateAccessToken]);

  const login = async (email, password) => {
    const response = await api.post("/api/auth/login", { email, password });
    const { user: loggedInUser, accessToken: token } = response.data;
    updateAccessToken(token);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (name, email, password) => {
    const response = await api.post("/api/auth/register", { name, email, password });
    const { user: registeredUser, accessToken: token } = response.data;
    updateAccessToken(token);
    setUser(registeredUser);
    return registeredUser;
  };

  const loginWithGoogle = async (googlePayload) => {
    const response = await api.post("/api/auth/google", googlePayload);
    const { user: googleUser, accessToken: token } = response.data;
    updateAccessToken(token);
    setUser(googleUser);
    return googleUser;
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch (err) {
      console.warn("Logout request failed:", err);
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        guestSession,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        setGuestSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;

