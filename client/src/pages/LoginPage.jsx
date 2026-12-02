import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../store/authStore.jsx";
import AuthLayout, { AuthField, AuthSubmitButton } from "../components/auth/AuthLayout.jsx";
import GoogleAuthButton from "../components/auth/GoogleAuthButton.jsx";

export const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.message ||
        "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (googleAccessToken) => {
    await loginWithGoogle({ accessToken: googleAccessToken });
    navigate(from, { replace: true });
  };

  return (
    <AuthLayout
      badgeText="Member Access"
      title="Welcome back"
      subtitle="Sign in to upload codebases, manage rooms, and collaborate in real time."
      error={error}
      altPrompt="Don't have an account?"
      altLinkText="Sign up"
      altLinkTo="/register"
    >
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <AuthField
          label="Email Address"
          type="email"
          required
          autoFocus
          autoComplete="email"
          placeholder="you@domain.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <AuthField
          label="Password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <AuthSubmitButton loading={loading || googleLoading} label="Sign In" loadingLabel="Signing in..." />
      </form>

      <GoogleAuthButton
        label="Continue with Google"
        disabled={loading}
        onLoadingChange={setGoogleLoading}
        onSuccess={handleGoogleSuccess}
        onError={setError}
      />
    </AuthLayout>
  );
};

export default LoginPage;
