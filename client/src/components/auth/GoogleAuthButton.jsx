import React, { useEffect, useState } from "react";

let gsiLoadPromise = null;

const loadGoogleScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Window unavailable"));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => {
        gsiLoadPromise = null;
        reject(new Error("Failed to load Google Sign-In script."));
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error("Failed to load Google Sign-In script."));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
};

/**
 * Responsive Google OAuth Sign-In button using Google Identity Services token client.
 */
export const GoogleAuthButton = ({
  label = "Continue with Google",
  disabled = false,
  onSuccess,
  onError,
  onLoadingChange,
}) => {
  const [busy, setBusy] = useState(false);
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

  useEffect(() => {
    if (clientId) {
      loadGoogleScript().catch(() => {});
    }
  }, [clientId]);

  const setPending = (next) => {
    setBusy(next);
    onLoadingChange?.(next);
  };

  const handleClick = async () => {
    if (disabled || busy) return;
    onError?.(null);

    if (!clientId) {
      onError?.("Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID).");
      return;
    }

    try {
      setPending(true);
      await loadGoogleScript();

      if (!window.google?.accounts?.oauth2) {
        throw new Error("Google OAuth client failed to initialize.");
      }

      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (tokenResponse) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            setPending(false);
            if (tokenResponse?.error !== "access_denied") {
              onError?.(tokenResponse?.error_description || "Google sign-in failed.");
            }
            return;
          }

          try {
            await onSuccess?.(tokenResponse.access_token);
          } catch (err) {
            onError?.(
              err?.response?.data?.error ||
              err?.message ||
              "Google sign-in failed. Please try again."
            );
          } finally {
            setPending(false);
          }
        },
        error_callback: (err) => {
          setPending(false);
          if (err?.type === "popup_closed") return;
          if (err?.type === "popup_failed_to_open") {
            onError?.("Popup was blocked by your browser. Please allow popups and try again.");
            return;
          }
          onError?.("Google sign-in could not be completed.");
        },
      });

      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (err) {
      setPending(false);
      onError?.(err?.message || "Unable to connect to Google Sign-In.");
    }
  };

  const isDisabled = disabled || busy;

  return (
    <div style={{ width: "100%", marginTop: "14px" }}>
      {/* Divider */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          marginBottom: "14px",
        }}
      >
        <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
        <span
          style={{
            fontSize: "11.5px",
            fontWeight: 600,
            color: "#94a3b8",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          or
        </span>
        <div style={{ flex: 1, height: "1px", background: "#e2e8f0" }} />
      </div>

      <button
        type="button"
        onClick={handleClick}
        disabled={isDisabled}
        style={{
          width: "100%",
          minHeight: "44px",
          padding: "10px 16px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          background: isDisabled ? "#f8fafc" : "#ffffff",
          color: isDisabled ? "#94a3b8" : "#0f172a",
          fontSize: "14px",
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          cursor: isDisabled ? "not-allowed" : "pointer",
          boxSizing: "border-box",
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
          transition: "background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
        }}
        onMouseEnter={(e) => {
          if (!isDisabled) {
            e.currentTarget.style.background = "#f8fafc";
            e.currentTarget.style.borderColor = "#cbd5e1";
          }
        }}
        onMouseLeave={(e) => {
          if (!isDisabled) {
            e.currentTarget.style.background = "#ffffff";
            e.currentTarget.style.borderColor = "#e2e8f0";
          }
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0 }} aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>{busy ? "Connecting to Google..." : label}</span>
      </button>
    </div>
  );
};

export default GoogleAuthButton;
