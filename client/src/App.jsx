import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./store/authStore.jsx";
import { WorkspaceThemeProvider } from "./utils/workspaceTheme.js";
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import UploadPage from "./pages/UploadPage.jsx";
import GraphPage from "./pages/GraphPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import RoomPage from "./pages/RoomPage.jsx";

function App() {
  return (
    <AuthProvider>
      <WorkspaceThemeProvider>
        <BrowserRouter>
          <div style={{ minHeight: "100dvh" }}>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Public Room Route (handles its own guest vs user access) */}
              <Route path="/room/:roomId" element={<RoomPage />} />

              {/* Protected Routes */}
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <UploadPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/graph/:sessionId"
                element={
                  <ProtectedRoute>
                    <GraphPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </WorkspaceThemeProvider>
    </AuthProvider>
  );
}

export default App;
