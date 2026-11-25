import React, { createContext, useContext, useState, useEffect, useMemo } from "react";

const STORAGE_KEY = "codemesh:workspace-theme";

export const LIGHT_TOKENS = {
  mode: "light",
  isDark: false,
  bg: "#f8fafc",
  bgSubtle: "#f1f5f9",
  surface: "#ffffff",
  surfaceElevated: "rgba(255, 255, 255, 0.96)",
  surfaceMuted: "#fafafa",
  surfaceHover: "#f1f5f9",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  text: "#0f172a",
  textSecondary: "#475569",
  textMuted: "#64748b",
  textFaint: "#94a3b8",
  graphBg: "#f8fafc",
  graphDots: "#cbd5e1",
  editorBg: "#ffffff",
  monacoTheme: "vs",
  accent: "#10b981",
  accentText: "#059669",
  accentBg: "#f0fdf4",
  accentBorder: "#bbf7d0",
  blue: "#2563eb",
  blueBg: "#eff6ff",
  blueBorder: "#bfdbfe",
  purple: "#7c3aed",
  purpleBg: "#faf5ff",
  purpleBorder: "#e9d5ff",
  teal: "#0d9488",
  tealBg: "#f0fdfa",
  tealBorder: "#99f6e4",
  indigo: "#4f46e5",
  indigoBg: "#eef2ff",
  indigoBorder: "#c7d2fe",
  amber: "#d97706",
  amberBg: "#fffbeb",
  amberBorder: "#fde68a",
  danger: "#dc2626",
  dangerBg: "#fef2f2",
  dangerBorder: "#fecaca",
  shadowSm: "0 1px 3px rgba(15, 23, 42, 0.06)",
  shadowMd: "0 8px 24px rgba(15, 23, 42, 0.08)",
  shadowLg: "0 16px 40px rgba(15, 23, 42, 0.12)",
  divider: "#e2e8f0",
  dividerHover: "#3b82f6",
};

export const DARK_TOKENS = {
  mode: "dark",
  isDark: true,
  bg: "#090d16",
  bgSubtle: "#0d1117",
  surface: "#0f172a",
  surfaceElevated: "rgba(15, 23, 42, 0.96)",
  surfaceMuted: "#161b22",
  surfaceHover: "rgba(255, 255, 255, 0.06)",
  border: "rgba(255, 255, 255, 0.1)",
  borderStrong: "#30363d",
  text: "#f8fafc",
  textSecondary: "#cbd5e1",
  textMuted: "#94a3b8",
  textFaint: "#64748b",
  graphBg: "#090d16",
  graphDots: "#1e293b",
  editorBg: "#1e1e1e",
  monacoTheme: "vs-dark",
  accent: "#10b981",
  accentText: "#34d399",
  accentBg: "rgba(16, 185, 129, 0.14)",
  accentBorder: "rgba(16, 185, 129, 0.35)",
  blue: "#38bdf8",
  blueBg: "rgba(56, 189, 248, 0.14)",
  blueBorder: "rgba(56, 189, 248, 0.35)",
  purple: "#c084fc",
  purpleBg: "rgba(168, 85, 247, 0.16)",
  purpleBorder: "rgba(168, 85, 247, 0.35)",
  teal: "#2dd4bf",
  tealBg: "rgba(45, 212, 191, 0.14)",
  tealBorder: "rgba(45, 212, 191, 0.35)",
  indigo: "#818cf8",
  indigoBg: "rgba(129, 140, 248, 0.16)",
  indigoBorder: "rgba(129, 140, 248, 0.35)",
  amber: "#f59e0b",
  amberBg: "rgba(245, 158, 11, 0.14)",
  amberBorder: "rgba(245, 158, 11, 0.35)",
  danger: "#f85149",
  dangerBg: "rgba(248, 81, 73, 0.12)",
  dangerBorder: "rgba(248, 81, 73, 0.35)",
  shadowSm: "0 2px 8px rgba(0, 0, 0, 0.35)",
  shadowMd: "0 8px 24px rgba(0, 0, 0, 0.5)",
  shadowLg: "0 16px 45px rgba(0, 0, 0, 0.65)",
  divider: "rgba(255, 255, 255, 0.08)",
  dividerHover: "#38bdf8",
};

const WorkspaceThemeContext = createContext({
  theme: "light",
  tokens: LIGHT_TOKENS,
  toggleTheme: () => {},
  setTheme: () => {},
});

export const WorkspaceThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      tokens: theme === "dark" ? DARK_TOKENS : LIGHT_TOKENS,
      toggleTheme: () => setThemeState((t) => (t === "dark" ? "light" : "dark")),
      setTheme: setThemeState,
    }),
    [theme]
  );

  return React.createElement(
    WorkspaceThemeContext.Provider,
    { value },
    children
  );
};

export const useWorkspaceTheme = () => useContext(WorkspaceThemeContext);

export default WorkspaceThemeContext;
