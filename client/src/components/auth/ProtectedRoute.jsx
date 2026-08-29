import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../store/authStore.jsx";

export const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#090d16",
          color: "#94a3b8",
          gap: 16,
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            border: "3px solid rgba(56, 189, 248, 0.15)",
            borderTopColor: "#38bdf8",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <p style={{ fontSize: 13, letterSpacing: 0.3 }}>Authenticating session...</p>
        <style>
          {`
            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;

