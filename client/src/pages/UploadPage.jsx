import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import UploadZone from "../components/upload/UploadZone.jsx";
import { useGraphData } from "../hooks/useGraphData.js";
import { useAuth } from "../store/authStore.jsx";
import { useViewport } from "../hooks/useViewport.js";

/* ─── Data ───────────────────────────────────────────────────────────────────── */

const LANGUAGES = [
  { dot: "#eab308", label: "JavaScript" },
  { dot: "#3b82f6", label: "TypeScript" },
  { dot: "#10b981", label: "JSX / TSX" },
  { dot: "#a855f7", label: "Python" },
];

const FEATURES = [
  {
    icon: (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="3" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v3m0 14v3M2 12h3m14 0h3M4.93 4.93l2.12 2.12m9.9 9.9 2.12 2.12M4.93 19.07l2.12-2.12m9.9-9.9 2.12-2.12" />
      </svg>
    ),
    accent: "#10b981",
    accentBg: "#f0fdf4",
    accentBorder: "#bbf7d0",
    label: "AST Engine",
    tech: "Tree-sitter + Dagre",
    title: "Live AST Graph",
    desc: "Every function, class, import, and call relationship is mapped instantly. No code execution — just pure static analysis. Press Ctrl+S to re-parse and push updates live to every peer.",
    pills: ["Functions", "Classes", "Files", "3× Zoom"],
  },
  {
    icon: (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    accent: "#3b82f6",
    accentBg: "#eff6ff",
    accentBorder: "#bfdbfe",
    label: "Multiplayer",
    tech: "Yjs CRDT",
    title: "Multi-Cursor Editing",
    desc: "Click any graph node to jump to exact lines in Monaco. Multiple teammates edit the same file simultaneously — colored cursors, live selections, conflict-free thanks to Yjs CRDT.",
    pills: ["Conflict-Free", "Colored Cursors", "Live Selections"],
  },
  {
    icon: (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
      </svg>
    ),
    accent: "#f59e0b",
    accentBg: "#fffbeb",
    accentBorder: "#fde68a",
    label: "Live Audio",
    tech: "WebRTC P2P",
    title: "Built-In Voice Call",
    desc: "Discuss architecture without switching to Zoom. Join the floating Voice Dock for low-latency peer-to-peer audio with mute, deafen toggle, and live speaking rings — all inside the workspace.",
    pills: ["P2P Mesh", "No relay server", "Mute / Deafen"],
  },
  {
    icon: (
      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    accent: "#a855f7",
    accentBg: "#faf5ff",
    accentBorder: "#e9d5ff",
    label: "AI",
    tech: "Groq + ChromaDB",
    title: "Repository-Grounded AI",
    desc: "Source files are indexed as 60-line overlapping chunks in ChromaDB and queried via Groq LPU in ~350ms. Stale vectors are selectively invalidated whenever code is synced — always up to date.",
    pills: ["350ms responses", "Auto re-index", "Gemini embeddings"],
  },
];

const STEPS = [
  {
    num: "01",
    color: "#10b981",
    colorBg: "#f0fdf4",
    colorBorder: "#bbf7d0",
    title: "Drop your project ZIP",
    desc: "Multer extracts it in-memory. node_modules, .git, and build artifacts are automatically excluded — zero config, nothing to install.",
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
      </svg>
    ),
  },
  {
    num: "02",
    color: "#3b82f6",
    colorBg: "#eff6ff",
    colorBorder: "#bfdbfe",
    title: "Visualize & edit together",
    desc: "Tree-sitter builds the live AST graph. Click nodes, jump to code, edit with teammates using Yjs CRDT multi-cursors — Ctrl+S re-parses and broadcasts instantly.",
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    num: "03",
    color: "#a855f7",
    colorBg: "#faf5ff",
    colorBorder: "#e9d5ff",
    title: "Talk & ask the AI",
    desc: "Voice call your teammates through the WebRTC dock. Ask the Groq + ChromaDB RAG anything about your codebase — answers grounded in your actual code, not hallucinations.",
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
];

/* ─── WorkspacePreview ───────────────────────────────────────────────────────── */

const WorkspacePreview = ({ isCompact = false }) => {
  const [mobilePane, setMobilePane] = useState("graph");

  return (
  <div style={{
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    borderRadius: "20px",
    border: "1px solid #e2e8f0",
    background: "#ffffff",
    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05), 0 20px 60px -10px rgba(16,185,129,0.12), 0 0 0 1px rgba(16,185,129,0.06)",
    overflow: "hidden",
  }}>
    {/* Rainbow top bar */}
    <div style={{ height: "3px", background: "linear-gradient(90deg, #10b981, #3b82f6, #a855f7)" }} />

    {/* Chrome bar */}
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "9px 14px", borderBottom: "1px solid #f1f5f9", background: "#fafafa",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "5px", minWidth: 0 }}>
        {["#fca5a5","#fcd34d","#6ee7b7"].map(c => (
          <span key={c} style={{ width: 9, height: 9, borderRadius: "50%", background: c, display: "inline-block", flexShrink: 0 }} />
        ))}
        <span style={{ fontFamily: "monospace", fontSize: "10px", color: "#94a3b8", marginLeft: "7px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          room/a8f2 · auth-service.zip
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "5px", flexShrink: 0 }}>
        {[["S","#6ee7b7"],["Y","#93c5fd"],["A","#c4b5fd"]].map(([l,c], i) => (
          <span key={l} style={{
            width: 20, height: 20, borderRadius: "50%", background: c,
            border: "2px solid white", display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: "8px", fontWeight: 700, color: "#0f172a",
            marginLeft: i === 0 ? 0 : "-5px",
          }}>{l}</span>
        ))}
        <span style={{
          marginLeft: "4px", display: "inline-flex", alignItems: "center", gap: "3px",
          padding: "1px 7px", borderRadius: "999px", background: "#f0fdf4",
          border: "1px solid #bbf7d0", fontSize: "9px", fontWeight: 600, color: "#059669",
        }}>
          <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
          3 live
        </span>
      </div>
    </div>

    {/* Compact mobile switcher so visitors can preview both AST Graph & Monaco+AI */}
    {isCompact && (
      <div style={{ display: "flex", gap: "6px", padding: "8px 12px", borderBottom: "1px solid #f1f5f9", background: "#ffffff" }}>
        {[
          { key: "graph", label: "AST Graph" },
          { key: "code", label: "Editor + AI" },
        ].map((tab) => {
          const active = mobilePane === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMobilePane(tab.key)}
              style={{
                flex: 1,
                padding: "6px 10px",
                borderRadius: "8px",
                border: active ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                background: active ? "#f0fdf4" : "#f8fafc",
                color: active ? "#059669" : "#64748b",
                fontSize: "11px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    )}

    {/* Split: Graph + Monaco */}
    <div style={{ display: "grid", gridTemplateColumns: isCompact ? "minmax(0, 1fr)" : "minmax(0, 5fr) minmax(0, 7fr)", minHeight: "230px" }}>
      {/* Left: AST graph */}
      {(!isCompact || mobilePane === "graph") && (
      <div style={{
        minWidth: 0,
        borderRight: isCompact ? "none" : "1px solid #f1f5f9", padding: "12px",
        background: "radial-gradient(circle at 50% 40%, #f8fafc 0%, #f1f5f9 100%)",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <span style={{ fontFamily: "monospace", fontSize: "8px", fontWeight: 700, letterSpacing: "0.1em", color: "#94a3b8", textTransform: "uppercase" }}>AST Graph</span>
          <span style={{ fontFamily: "monospace", fontSize: "8px", color: "#3b82f6", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "4px", padding: "1px 5px" }}>Ctrl+S Sync</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "7px", alignItems: "center" }}>
          {[
            { label: "src/auth.js", color: "#3b82f6", bg: "#eff6ff", border: "#bfdbfe", extra: null },
            { label: "verifyToken()", color: "#10b981", bg: "#f0fdf4", border: "#6ee7b7", extra: "L14-28" },
            { label: "SessionStore", color: "#a855f7", bg: "#faf5ff", border: "#d8b4fe", extra: null },
          ].map((n, i) => (
            <React.Fragment key={n.label}>
              <div style={{
                width: "100%", maxWidth: "160px", borderRadius: "7px",
                border: `1px solid ${n.border}`, background: n.bg, padding: "6px 9px",
                boxShadow: n.extra ? "0 0 14px rgba(16,185,129,0.18)" : "0 1px 3px rgba(0,0,0,0.04)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: n.color, flexShrink: 0 }} />
                  <span style={{ fontFamily: "monospace", fontSize: "10px", fontWeight: 600, color: "#1e293b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.label}</span>
                  {n.extra && <span style={{ marginLeft: "auto", fontFamily: "monospace", fontSize: "8px", color: "#10b981" }}>{n.extra}</span>}
                </div>
              </div>
              {i < 2 && <div style={{ width: 1, height: 12, background: `linear-gradient(to bottom, ${n.color}50, ${["#10b981","#a855f7"][i]}50)` }} />}
            </React.Fragment>
          ))}
        </div>
        <div style={{
          marginTop: "10px", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "5px 9px", borderRadius: "7px", background: "#f0fdf4", border: "1px solid #bbf7d0",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
            <span style={{ fontSize: "9px", fontWeight: 600, color: "#059669" }}>Voice Connected</span>
          </div>
          <span style={{ fontSize: "9px", fontFamily: "monospace", background: "#fee2e2", color: "#ef4444", padding: "1px 5px", borderRadius: "3px" }}>Live</span>
        </div>
      </div>
      )}

      {/* Right: Monaco */}
      {(!isCompact || mobilePane === "code") && (
      <div style={{ minWidth: 0, background: "#fafafa", padding: "12px", fontFamily: "monospace", fontSize: "10px", display: "flex", flexDirection: "column", justifyContent: "space-between", overflowWrap: "anywhere", wordBreak: "break-word" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", borderBottom: "1px solid #f1f5f9", paddingBottom: "7px", marginBottom: "9px", minWidth: 0 }}>
            <span style={{ color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>src/auth.js</span>
            <span style={{ color: "#10b981", flexShrink: 0 }}>Yjs CRDT · Synced</span>
          </div>
          <div style={{ lineHeight: "1.75", color: "#64748b", minWidth: 0 }}>
            <div style={{ display: "flex", gap: "8px", minWidth: 0 }}>
              <span style={{ width: 14, flexShrink: 0, textAlign: "right", color: "#cbd5e1", userSelect: "none" }}>12</span>
              <span style={{ minWidth: 0, flex: 1 }}><span style={{ color: "#7c3aed" }}>export const</span> <span style={{ color: "#1d4ed8" }}>verifyToken</span> = (req) =&gt; {"{"}</span>
            </div>
            {[13, 14].map((ln) => (
              <div key={ln} style={{ display: "flex", gap: "8px", background: "#eff6ff", borderLeft: "2px solid #3b82f6", paddingLeft: "2px", marginLeft: "-2px", borderRadius: "0 3px 3px 0" }}>
                <span style={{ width: 14, textAlign: "right", color: "#93c5fd", userSelect: "none" }}>{ln}</span>
                <span style={{ display: "flex", alignItems: "center", flexWrap: "wrap" }}>
                  {ln === 13 ? (
                    <><span style={{ color: "#7c3aed" }}>const</span>{" token = req.headers.auth;"}</>
                  ) : (
                    <>
                      <span style={{ color: "#7c3aed" }}>return</span>{" "}
                      <span style={{ color: "#059669" }}>jwt.verify(token)</span>
                      <span style={{ display: "inline-flex", alignItems: "center", marginLeft: "2px" }}>
                        <span style={{ width: 2, height: 13, background: "#f59e0b", display: "inline-block" }} />
                        <span style={{ marginLeft: 2, background: "#f59e0b", color: "#0f172a", fontSize: "7px", fontWeight: 700, padding: "0 3px", borderRadius: "3px" }}>Yogesh</span>
                      </span>
                    </>
                  )}
                </span>
              </div>
            ))}
            <div style={{ display: "flex", gap: "8px" }}>
              <span style={{ width: 14, textAlign: "right", color: "#cbd5e1", userSelect: "none" }}>15</span>
              <span>{"}"}</span>
            </div>
          </div>
        </div>
        <div style={{ marginTop: "10px", padding: "9px 11px", borderRadius: "9px", background: "#faf5ff", border: "1px solid #e9d5ff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ fontSize: "8px", fontWeight: 700, letterSpacing: "0.08em", color: "#7c3aed", textTransform: "uppercase" }}>Groq LPU · RAG</span>
            <span style={{ fontSize: "8px", color: "#94a3b8" }}>340ms</span>
          </div>
          <p style={{ fontSize: "10px", lineHeight: "1.5", color: "#475569", margin: 0 }}>
            Validates tokens against <code style={{ color: "#059669", background: "#f0fdf4", padding: "0 2px", borderRadius: "2px" }}>SessionStore</code> and re-indexes when synced.
          </p>
        </div>
      </div>
      )}
    </div>
  </div>
  );
};

/* ─── Feature Card ───────────────────────────────────────────────────────────── */

const FeatureCard = ({ f }) => (
  <div
    className="feature-card"
    style={{
      minWidth: "280px",
      flex: "0 0 280px",
      scrollSnapAlign: "start",
      borderRadius: "16px",
      border: "1px solid #e2e8f0",
      background: "#ffffff",
      padding: "24px",
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      transition: "box-shadow 0.2s, border-color 0.2s",
    }}
    onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 8px 32px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor = f.accent + "60"; }}
    onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.borderColor = "#e2e8f0"; }}
  >
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
      <div style={{
        width: "40px", height: "40px", borderRadius: "10px",
        background: f.accentBg, border: `1px solid ${f.accentBorder}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: f.accent, flexShrink: 0,
      }}>
        {f.icon}
      </div>
      <span style={{
        fontFamily: "monospace", fontSize: "10px", color: "#94a3b8",
        background: "#f8fafc", border: "1px solid #e2e8f0",
        padding: "2px 7px", borderRadius: "5px",
      }}>{f.tech}</span>
    </div>
    <div>
      <div style={{
        display: "inline-block", fontFamily: "monospace", fontSize: "9px",
        fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
        color: f.accent, background: f.accentBg, border: `1px solid ${f.accentBorder}`,
        padding: "2px 7px", borderRadius: "5px", marginBottom: "6px",
      }}>{f.label}</div>
      <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", lineHeight: 1.3, margin: 0 }}>{f.title}</h3>
    </div>
    <p style={{ fontSize: "13px", lineHeight: 1.65, color: "#64748b", margin: 0, flex: 1 }}>{f.desc}</p>
    {f.pills && (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "auto" }}>
        {f.pills.map(p => (
          <span key={p} style={{
            fontFamily: "monospace", fontSize: "10px", padding: "3px 9px",
            borderRadius: "5px", border: `1px solid ${f.accentBorder}`,
            background: f.accentBg, color: f.accent,
          }}>{p}</span>
        ))}
      </div>
    )}
  </div>
);

/* ─── Main Page ──────────────────────────────────────────────────────────────── */

const UploadPage = () => {
  const { upload, loading, error } = useGraphData();
  const { user } = useAuth();
  const { isCompact, isMobile } = useViewport();
  const carouselRef = useRef(null);
  const [activeCard, setActiveCard] = useState(0);

  const scrollToCard = (i) => {
    if (!carouselRef.current) return;
    const cards = carouselRef.current.children;
    if (cards[i]) {
      cards[i].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
    }
    setActiveCard(i);
  };

  return (
    <div style={{
      minHeight: "100vh", width: "100%", background: "#ffffff", color: "#0f172a",
      display: "flex", flexDirection: "column", overflowX: "clip",
      fontFamily: "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
    }}>

      {/* ─── Sticky Header ─── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        borderBottom: "1px solid #f1f5f9",
        background: "rgba(255,255,255,0.90)",
        backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
      }}>
        <div className="container" style={{ height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
            <div style={{
              width: "32px", height: "32px", borderRadius: "9px",
              background: "linear-gradient(135deg, #10b981, #3b82f6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 2px 8px rgba(16,185,129,0.3)",
            }}>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <span style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "-0.02em", color: "#0f172a" }}>CodeMesh</span>
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span className="pill-status hidden-sm">
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              AST Engine Ready
            </span>
            {user ? (
              <Link to="/dashboard" className="nav-btn nav-btn-primary">Dashboard</Link>
            ) : (
              <Link to="/login" className="nav-btn">Sign in</Link>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>

        {/* ─── Hero ─── */}
        <section style={{ background: "linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)" }}>
          <div className="container hero-grid" style={{ paddingTop: isMobile ? "28px" : "56px", paddingBottom: isMobile ? "48px" : "72px" }}>
            {/* Left text + upload */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", width: "100%", minWidth: 0 }}>
              <div className="pill-status" style={{ marginBottom: isMobile ? "14px" : "20px", fontFamily: "monospace", fontSize: isCompact ? "10.5px" : "12px", maxWidth: "100%" }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", display: "inline-block", flexShrink: 0 }} />
                Collaborative Code Visualization Platform
              </div>

              <h1 style={{
                fontSize: "clamp(26px, 6.2vw, 54px)", fontWeight: 800,
                lineHeight: 1.08, letterSpacing: "-0.03em", color: "#0f172a", marginBottom: "16px",
                maxWidth: "100%", overflowWrap: "break-word",
              }}>
                Codebases aren't{" "}
                <span style={{ background: "linear-gradient(135deg,#10b981,#3b82f6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                  flat files.
                </span>
                <br />
                See the mesh.{" "}
                <span style={{ background: "linear-gradient(135deg,#3b82f6,#a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                  Edit together.
                </span>
              </h1>

              <p style={{ fontSize: "clamp(14px,2vw,15px)", lineHeight: 1.7, color: "#475569", marginBottom: "20px", maxWidth: "480px" }}>
                Drop a ZIP archive to generate an interactive Tree-sitter AST graph synced with
                a multi-cursor Monaco editor, built-in WebRTC voice calling, and Groq-powered
                RAG explanations.
              </p>

              {/* Language chips */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "7px", marginBottom: "22px" }}>
                {LANGUAGES.map(l => (
                  <span key={l.label} style={{
                    display: "inline-flex", alignItems: "center", gap: "5px",
                    padding: "4px 11px", borderRadius: "8px",
                    border: "1px solid #e2e8f0", background: "#f8fafc",
                    fontSize: "12px", fontWeight: 500, color: "#334155",
                  }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: l.dot, flexShrink: 0 }} />
                    {l.label}
                  </span>
                ))}
              </div>

              {/* Upload zone */}
              <div id="upload-zone" style={{ width: "100%", maxWidth: "520px", minWidth: 0 }}>
                <UploadZone onUpload={upload} loading={loading} error={error} />
              </div>
              <p style={{ marginTop: "11px", fontSize: "11.5px", color: "#94a3b8" }}>
                No account required · In-memory ZIP parsing · Shareable multiplayer rooms
              </p>
            </div>

            {/* Right / Below on mobile: workspace preview */}
            <div className="preview-col" style={{ width: "100%", minWidth: 0 }}>
              <WorkspacePreview isCompact={isCompact} />
            </div>
          </div>
        </section>

        {/* ─── How It Works ─── */}
        <section style={{ borderTop: "1px solid #f1f5f9" }}>
          <div className="container" style={{ paddingTop: "64px", paddingBottom: "64px" }}>
            <div style={{ marginBottom: "44px", textAlign: "center" }}>
              <div className="section-label" style={{ color: "#10b981" }}>How It Works</div>
              <h2 className="section-heading">From ZIP to live workspace in seconds</h2>
            </div>

            {/* Steps — responsive: stacked on mobile, row on desktop */}
            <div className="steps-grid">
              {STEPS.map((s, i) => (
                <React.Fragment key={s.num}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "14px" }}>
                    {/* Circle */}
                    <div style={{
                      width: "56px", height: "56px", borderRadius: "50%",
                      background: s.colorBg, border: `2px solid ${s.colorBorder}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: s.color, flexShrink: 0,
                    }}>
                      {s.icon}
                    </div>
                    <div>
                      <div style={{ fontFamily: "monospace", fontSize: "10px", fontWeight: 700, color: s.color, marginBottom: "4px" }}>{s.num}</div>
                      <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a", marginBottom: "8px", lineHeight: 1.3 }}>{s.title}</h3>
                      <p style={{ fontSize: "13px", lineHeight: 1.65, color: "#64748b", maxWidth: "240px", margin: "0 auto" }}>{s.desc}</p>
                    </div>
                  </div>
                  {/* Connector arrow — hidden on mobile */}
                  {i < STEPS.length - 1 && (
                    <div className="step-arrow">
                      <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Feature Cards (swipeable on mobile) ─── */}
        <section style={{ borderTop: "1px solid #f1f5f9", background: "#fafafa", overflowX: "hidden" }}>
          <div className="container" style={{ paddingTop: "64px", paddingBottom: "64px" }}>
            <div style={{ marginBottom: "36px" }}>
              <div className="section-label" style={{ color: "#3b82f6" }}>Core Capabilities</div>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <h2 className="section-heading" style={{ marginBottom: 0 }}>Built for real-time code comprehension</h2>
                {/* Swipe hint — only visible on mobile */}
                <span className="swipe-hint">Swipe to explore →</span>
              </div>
            </div>

            {/* Scroll carousel */}
            <div
              ref={carouselRef}
              className="feature-carousel"
              onScroll={e => {
                const el = e.currentTarget;
                const maxScroll = el.scrollWidth - el.clientWidth;
                if (maxScroll <= 0) return;
                const ratio = el.scrollLeft / maxScroll;
                setActiveCard(Math.min(FEATURES.length - 1, Math.max(0, Math.round(ratio * (FEATURES.length - 1)))));
              }}
            >
              {FEATURES.map(f => <FeatureCard key={f.title} f={f} />)}
            </div>

            {/* Dot indicators — only visible on mobile */}
            <div className="carousel-dots">
              {FEATURES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => scrollToCard(i)}
                  style={{
                    width: i === activeCard ? "20px" : "7px",
                    height: "7px",
                    borderRadius: "999px",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                    background: i === activeCard ? "#10b981" : "#e2e8f0",
                    transition: "all 0.25s",
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ─── CTA / Closing Banner ─── */}
        <section style={{ borderTop: "1px solid #f1f5f9" }}>
          <div className="container" style={{ paddingTop: "72px", paddingBottom: "80px" }}>
            <div style={{
              borderRadius: "24px",
              background: "linear-gradient(135deg, #f0fdf4 0%, #eff6ff 50%, #faf5ff 100%)",
              border: "1px solid #e2e8f0",
              padding: "clamp(32px, 6vw, 56px)",
              textAlign: "center",
              position: "relative",
              overflow: "hidden",
            }}>
              {/* Decorative circles */}
              <div style={{ position: "absolute", top: "-40px", left: "-40px", width: "180px", height: "180px", borderRadius: "50%", background: "rgba(16,185,129,0.06)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: "-50px", right: "-30px", width: "220px", height: "220px", borderRadius: "50%", background: "rgba(168,85,247,0.06)", pointerEvents: "none" }} />

              <div style={{ position: "relative", zIndex: 1 }}>
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  padding: "4px 14px", borderRadius: "999px",
                  background: "rgba(16,185,129,0.1)", border: "1px solid #bbf7d0",
                  fontSize: "12px", fontWeight: 600, color: "#059669",
                  marginBottom: "20px", fontFamily: "monospace",
                }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
                  Zero setup required
                </div>

                <h2 style={{
                  fontSize: "clamp(24px, 4vw, 40px)", fontWeight: 800,
                  letterSpacing: "-0.025em", color: "#0f172a", marginBottom: "14px", lineHeight: 1.1,
                }}>
                  Ready to explore your codebase?
                </h2>
                <p style={{ fontSize: "clamp(14px, 2vw, 16px)", color: "#475569", lineHeight: 1.7, marginBottom: "32px", maxWidth: "480px", margin: "0 auto 32px" }}>
                  Drop a ZIP, share the room link with teammates, and start navigating your code
                  visually — no sign-up, no cloud uploads, no waiting.
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", justifyContent: "center", alignItems: "center" }}>
                  <a href="#upload-zone" style={{
                    display: "inline-flex", alignItems: "center", gap: "7px",
                    padding: "13px 28px", borderRadius: "12px",
                    background: "linear-gradient(135deg, #10b981, #3b82f6)",
                    color: "#ffffff", fontWeight: 700, fontSize: "14px",
                    textDecoration: "none",
                    boxShadow: "0 4px 20px rgba(16,185,129,0.25)",
                    transition: "opacity 0.15s, transform 0.15s",
                  }}
                    onMouseEnter={e => { e.currentTarget.style.opacity = "0.9"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "translateY(0)"; }}
                    onClick={e => {
                      e.preventDefault();
                      document.getElementById("upload-zone")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                  >
                    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Upload a Project
                  </a>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "center" }}>
                    {["No account needed", "50MB max", "7-day sessions"].map(t => (
                      <span key={t} style={{
                        display: "inline-flex", alignItems: "center", gap: "5px",
                        fontSize: "12px", color: "#64748b",
                      }}>
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#10b981" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* ─── Minimal Footer ─── */}
      <footer style={{ borderTop: "1px solid #f1f5f9", background: "#fafafa" }}>
        <div className="container" style={{
          minHeight: "52px", paddingTop: "14px", paddingBottom: "14px",
          display: "flex", alignItems: "center",
          justifyContent: "space-between", flexWrap: "wrap", gap: "8px 16px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
            <div style={{
              width: "20px", height: "20px", borderRadius: "5px",
              background: "linear-gradient(135deg, #10b981, #3b82f6)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>CodeMesh</span>
            <span style={{ fontSize: "12px", color: "#cbd5e1" }}>·</span>
            <span style={{ fontSize: "12px", color: "#94a3b8" }}>Real-Time Collaborative AST Workspace</span>
          </div>
        </div>
      </footer>

      {/* ─── Responsive Styles ─── */}
      <style>{`
        * { box-sizing: border-box; }

        .container {
          width: 100%;
          max-width: 1240px;
          margin: 0 auto;
          padding-left: clamp(14px, 4vw, 20px);
          padding-right: clamp(14px, 4vw, 20px);
        }
        @media (min-width: 1024px) {
          .container {
            padding-left: 32px;
            padding-right: 32px;
          }
        }

        /* Hero: asymmetric 2-col on desktop, clean stacked on mobile/tablet */
        .hero-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
          gap: 52px;
          align-items: center;
        }
        @media (max-width: 920px) {
          .hero-grid { grid-template-columns: minmax(0, 1fr); gap: 32px; }
        }

        /* Section labels */
        .section-label {
          font-family: monospace;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          margin-bottom: 8px;
        }
        .section-heading {
          font-size: clamp(22px, 3vw, 32px);
          font-weight: 700;
          letter-spacing: -0.025em;
          color: #0f172a;
          margin-bottom: 0;
          line-height: 1.2;
        }

        /* Steps: row on desktop, column on mobile */
        .steps-grid {
          display: flex;
          align-items: flex-start;
          justify-content: center;
          gap: 0;
        }
        .step-arrow {
          display: flex;
          align-items: center;
          padding: 0 16px;
          margin-top: -28px; /* align with circles */
          flex-shrink: 0;
        }
        @media (max-width: 640px) {
          .steps-grid {
            flex-direction: column;
            align-items: center;
            gap: 32px;
          }
          .step-arrow {
            transform: rotate(90deg);
            padding: 0;
            margin-top: 0;
          }
        }

        /* Feature carousel — edge-to-edge bleed on mobile */
        .feature-carousel {
          display: flex;
          gap: 14px;
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          -webkit-overflow-scrolling: touch;
          scroll-padding-left: clamp(14px, 4vw, 20px);
          margin-left: calc(-1 * clamp(14px, 4vw, 20px));
          margin-right: calc(-1 * clamp(14px, 4vw, 20px));
          padding-left: clamp(14px, 4vw, 20px);
          padding-right: clamp(14px, 4vw, 20px);
          padding-bottom: 10px;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .feature-carousel::-webkit-scrollbar { display: none; }
        .feature-card {
          min-width: 0 !important;
          flex: 0 0 82vw !important;
          max-width: 330px;
        }

        /* On desktop: balanced 2×2 grid (4-col on ultra-wide >= 1360px) */
        @media (min-width: 860px) {
          .feature-carousel {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 20px;
            overflow-x: visible;
            scroll-snap-type: none;
            margin-left: 0;
            margin-right: 0;
            padding-left: 0;
            padding-right: 0;
          }
          .feature-card { flex: none !important; max-width: none !important; }
          .swipe-hint { display: none !important; }
          .carousel-dots { display: none !important; }
        }
        @media (min-width: 1360px) {
          .feature-carousel {
            grid-template-columns: repeat(4, 1fr);
          }
        }

        /* Swipe hint + dots — only mobile */
        .swipe-hint {
          font-size: 12px;
          color: #94a3b8;
          font-style: italic;
          white-space: nowrap;
        }
        .carousel-dots {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          margin-top: 20px;
        }
        @media (min-width: 860px) {
          .swipe-hint { display: none; }
          .carousel-dots { display: none; }
        }

        /* Status pill */
        .pill-status {
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 999px;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          font-size: 11px;
          color: #059669;
          font-weight: 500;
          max-width: 100%;
        }

        /* Nav buttons */
        .nav-btn {
          padding: 6px 14px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          font-size: 13px;
          font-weight: 500;
          color: #334155;
          text-decoration: none;
          transition: border-color 0.15s, background 0.15s;
          white-space: nowrap;
        }
        .nav-btn:hover { border-color: #cbd5e1; background: #f8fafc; }
        .nav-btn-primary { font-weight: 600; color: #0f172a; }
        .nav-btn-primary:hover { border-color: #10b981; color: #059669; background: #f0fdf4; }

        /* Hide on small screens */
        .hidden-sm { display: flex; }
        @media (max-width: 540px) {
          .hidden-sm { display: none !important; }
        }

        /* Smooth scroll behaviour */
        html { scroll-behavior: smooth; }
      `}</style>
    </div>
  );
};

export default UploadPage;
