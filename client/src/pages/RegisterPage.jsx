import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../store/authStore.jsx";
import AuthLayout, { AuthField, AuthSubmitButton } from "../components/auth/AuthLayout.jsx";
import GoogleAuthButton from "../components/auth/GoogleAuthButton.jsx";

export const RegisterPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register(name, email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (googleAccessToken) => {
    await loginWithGoogle({ accessToken: googleAccessToken });
    navigate("/", { replace: true });
  };

  return (
    <AuthLayout
      badgeText="Create Workspace Account"
      title="Create your account"
      subtitle="Join CodeMesh to save collaboration rooms, annotate AST nodes, and review with your team."
      error={error}
      altPrompt="Already have an account?"
      altLinkText="Sign in"
      altLinkTo="/login"
    >
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <AuthField
          label="Full Name"
          type="text"
          required
          autoFocus
          autoComplete="name"
          placeholder="Shivam Srivastava"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <AuthField
          label="Email Address"
          type="email"
          required
          autoComplete="email"
          placeholder="you@domain.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <AuthField
          label="Password (min. 6 characters)"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <AuthSubmitButton loading={loading || googleLoading} label="Create Account" loadingLabel="Creating Account..." />
      </form>

      <GoogleAuthButton
        label="Sign up with Google"
        disabled={loading}
        onLoadingChange={setGoogleLoading}
        onSuccess={handleGoogleSuccess}
        onError={setError}
      />
    </AuthLayout>
  );
};

export default RegisterPage;
