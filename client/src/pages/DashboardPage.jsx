import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../store/authStore.jsx";
import { useViewport } from "../hooks/useViewport.js";
import api from "../utils/api.js";

export const DashboardPage = () => {
  const { user, logout } = useAuth();
  const { isCompact, isMobile } = useViewport();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/rooms/mine");
      setRooms(response.data.rooms || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to load your rooms.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleCopyLink = (roomId) => {
    const link = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(link);
    setCopiedId(roomId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDeleteRoom = async (roomId) => {
    if (!window.confirm("Are you sure you want to delete this room?")) return;
    try {
      await api.delete(`/api/rooms/${roomId}`);
      setRooms((prev) => prev.filter((r) => r.roomId !== roomId));
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete room");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const totalParticipants = useMemo(
    () => rooms.reduce((sum, r) => sum + (r.participants?.length || 1), 0),
    [rooms]
  );

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "linear-gradient(180deg, #f8fafc 0%, #ffffff 340px, #ffffff 100%)",
        color: "#0f172a",
        display: "flex",
        flexDirection: "column",
        overflowX: "hidden",
        fontFamily: "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif",
      }}
    >
      {/* ─── Sticky Light Header (matches UploadPage & AuthLayout) ─── */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          borderBottom: "1px solid #f1f5f9",
          background: "rgba(255,255,255,0.90)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        <div
          style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: isCompact ? "0 16px" : "0 28px",
            height: "56px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "9px",
                background: "linear-gradient(135deg, #10b981, #3b82f6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(16,185,129,0.3)",
              }}
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <span
              style={{
                fontSize: "15px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#0f172a",
              }}
            >
              CodeMesh
            </span>
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: isCompact ? "8px" : "10px" }}>
            <Link
              to="/"
              title="Upload new codebase"
              style={{
                padding: isCompact ? "6px 10px" : "6px 13px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #10b981, #3b82f6)",
                color: "#ffffff",
                fontSize: "12.5px",
                fontWeight: 600,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                boxShadow: "0 2px 10px rgba(16,185,129,0.22)",
                whiteSpace: "nowrap",
              }}
            >
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>{isCompact ? "New" : "Upload"}</span>
            </Link>

            {user && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: isCompact ? "4px" : "4px 10px 4px 5px",
                  borderRadius: "999px",
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                }}
              >
                <span
                  style={{
                    width: "24px",
                    height: "24px",
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #10b981, #3b82f6)",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "11px",
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {(user.name || "U").charAt(0).toUpperCase()}
                </span>
                {!isCompact && (
                  <span
                    style={{
                      fontSize: "12.5px",
                      fontWeight: 600,
                      color: "#334155",
                      maxWidth: "130px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {user.name}
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              style={{
                padding: isCompact ? "6px 10px" : "6px 12px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                background: "#ffffff",
                color: "#64748b",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
                transition: "border-color 0.15s, color 0.15s, background 0.15s",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#dc2626";
                e.currentTarget.style.borderColor = "#fecaca";
                e.currentTarget.style.background = "#fef2f2";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "#64748b";
                e.currentTarget.style.borderColor = "#e2e8f0";
                e.currentTarget.style.background = "#ffffff";
              }}
            >
              {isCompact ? "Exit" : "Logout"}
            </button>
          </div>
        </div>
      </header>

      {/* ─── Main Content ─── */}
      <main
        style={{
          flex: 1,
          width: "100%",
          maxWidth: "1120px",
          margin: "0 auto",
          padding: isCompact ? "24px 16px 48px" : "44px 28px 64px",
          boxSizing: "border-box",
        }}
      >
        {/* Welcome Banner Card */}
        <div
          style={{
            borderRadius: "20px",
            border: "1px solid #e2e8f0",
            background: "#ffffff",
            boxShadow:
              "0 4px 6px -1px rgba(0,0,0,0.03), 0 16px 40px -12px rgba(16,185,129,0.08)",
            overflow: "hidden",
            marginBottom: isCompact ? "24px" : "32px",
          }}
        >
          <div style={{ height: "3px", background: "linear-gradient(90deg, #10b981, #3b82f6, #a855f7)" }} />

          <div
            style={{
              padding: isCompact ? "22px 18px" : "28px 32px",
              display: "flex",
              alignItems: isMobile ? "flex-start" : "center",
              justifyContent: "space-between",
              flexDirection: isMobile ? "column" : "row",
              gap: "20px",
            }}
          >
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "3px 10px",
                  borderRadius: "999px",
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#059669",
                  marginBottom: "10px",
                  fontFamily: "monospace",
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "#10b981",
                  }}
                />
                Workspace Hub
              </div>

              <h1
                style={{
                  fontSize: "clamp(22px, 4vw, 30px)",
                  fontWeight: 800,
                  margin: 0,
                  color: "#0f172a",
                  letterSpacing: "-0.025em",
                  lineHeight: 1.15,
                }}
              >
                Welcome back, {user?.name || "Developer"}
              </h1>
              <p
                style={{
                  fontSize: "13.5px",
                  color: "#64748b",
                  margin: "6px 0 0 0",
                  lineHeight: 1.6,
                }}
              >
                Manage your active CodeMesh visualization rooms and invite teammates to collaborate live.
              </p>
            </div>

            <Link
              to="/"
              style={{
                width: isCompact ? "100%" : "auto",
                padding: "11px 20px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #10b981, #3b82f6)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13.5px",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 4px 16px rgba(16,185,129,0.24)",
                flexShrink: 0,
                transition: "opacity 0.15s ease",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.opacity = "0.92"; }}
              onMouseLeave={(e) => { e.currentTarget.style.opacity = "1"; }}
            >
              <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Upload New Codebase</span>
            </Link>
          </div>

          {/* Summary Stats Bar */}
          <div
            style={{
              borderTop: "1px solid #f1f5f9",
              background: "#fafafa",
              padding: isCompact ? "12px 18px" : "12px 32px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: isCompact ? "10px 18px" : "28px",
              fontSize: "12px",
              color: "#64748b",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981" }} />
              Active Rooms: <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{rooms.length}</strong>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#3b82f6" }} />
              Collaborators: <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{totalParticipants}</strong>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#a855f7" }} />
              Retention: <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>7 days</strong>
            </span>
          </div>
        </div>

        {/* Rooms Section */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "16px",
              gap: "12px",
            }}
          >
            <h2
              style={{
                fontSize: isCompact ? "16px" : "18px",
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                letterSpacing: "-0.015em",
              }}
            >
              My Collaboration Rooms ({rooms.length})
            </h2>
          </div>

          {loading ? (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "16px",
                textAlign: "center",
                padding: "56px 20px",
                color: "#64748b",
                fontSize: "14px",
              }}
            >
              Loading your rooms...
            </div>
          ) : error ? (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                borderRadius: "12px",
                padding: "14px 18px",
                fontSize: "13.5px",
              }}
            >
              {error}
            </div>
          ) : rooms.length === 0 ? (
            <div
              style={{
                background: "#ffffff",
                border: "1.5px dashed #cbd5e1",
                borderRadius: "18px",
                padding: isCompact ? "40px 18px" : "56px 24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "14px",
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                  color: "#3b82f6",
                }}
              >
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#0f172a", margin: "0 0 6px 0" }}>
                No active rooms yet
              </h3>
              <p style={{ fontSize: "13.5px", color: "#64748b", maxWidth: "420px", margin: "0 auto 22px", lineHeight: 1.6 }}>
                Upload any repository ZIP to inspect its AST graph and generate a live shareable room link for your team.
              </p>
              <Link
                to="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "10px 18px",
                  borderRadius: "10px",
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  color: "#059669",
                  fontSize: "13px",
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                Upload Codebase →
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {rooms.map((room) => {
                const dateStr = new Date(room.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });
                const participantsCount = room.participants?.length || 1;
                const isCopied = copiedId === room.roomId;

                return (
                  <div
                    key={room.roomId}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "16px",
                      padding: isCompact ? "16px" : "18px 22px",
                      display: "flex",
                      flexDirection: isMobile ? "column" : "row",
                      alignItems: isMobile ? "stretch" : "center",
                      justifyContent: "space-between",
                      gap: isCompact ? "14px" : "20px",
                      boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
                      transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = "#cbd5e1";
                      e.currentTarget.style.boxShadow = "0 8px 24px rgba(15, 23, 42, 0.06)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = "#e2e8f0";
                      e.currentTarget.style.boxShadow = "0 1px 3px rgba(15, 23, 42, 0.03)";
                    }}
                  >
                    {/* Left: Room ID + Date + Meta Chips */}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "8px 12px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "13px",
                            fontWeight: 700,
                            fontFamily: "monospace",
                            color: "#1d4ed8",
                            background: "#eff6ff",
                            padding: "4px 10px",
                            borderRadius: "8px",
                            border: "1px solid #bfdbfe",
                            whiteSpace: "nowrap",
                          }}
                        >
                          /room/{room.roomId}
                        </span>
                        <span style={{ fontSize: "12px", color: "#64748b", whiteSpace: "nowrap" }}>
                          Created {dateStr}
                        </span>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "8px",
                          marginTop: "10px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11.5px",
                            color: "#475569",
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                            padding: "3px 9px",
                            borderRadius: "6px",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Session:{" "}
                          <code style={{ color: "#0f172a", fontWeight: 600 }}>
                            {room.sessionId?.slice(0, 8)}...
                          </code>
                        </span>

                        <span
                          style={{
                            fontSize: "11.5px",
                            color: "#059669",
                            background: "#f0fdf4",
                            border: "1px solid #bbf7d0",
                            padding: "3px 9px",
                            borderRadius: "6px",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {participantsCount} participant{participantsCount === 1 ? "" : "s"}
                        </span>

                        <span
                          style={{
                            fontSize: "11.5px",
                            color: "#b45309",
                            background: "#fffbeb",
                            border: "1px solid #fde68a",
                            padding: "3px 9px",
                            borderRadius: "6px",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                          }}
                        >
                          Expires in 7 days
                        </span>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px",
                        flexShrink: 0,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleCopyLink(room.roomId)}
                        style={{
                          flex: isCompact ? "1 1 auto" : "none",
                          padding: "8px 13px",
                          borderRadius: "9px",
                          background: isCopied ? "#f0fdf4" : "#f8fafc",
                          border: isCopied ? "1px solid #86efac" : "1px solid #e2e8f0",
                          color: isCopied ? "#059669" : "#334155",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          transition: "all 0.15s ease",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <span>{isCopied ? "Copied!" : "Copy Link"}</span>
                      </button>

                      <Link
                        to={`/room/${room.roomId}`}
                        style={{
                          flex: isCompact ? "1 1 auto" : "none",
                          padding: "8px 15px",
                          borderRadius: "9px",
                          background: "linear-gradient(135deg, #10b981, #3b82f6)",
                          color: "#ffffff",
                          fontSize: "12.5px",
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          boxShadow: "0 2px 8px rgba(16,185,129,0.22)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <span>Open Room</span>
                        <span>→</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(room.roomId)}
                        title="Delete Room"
                        style={{
                          padding: "8px 12px",
                          borderRadius: "9px",
                          background: "#ffffff",
                          border: "1px solid #fecaca",
                          color: "#dc2626",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "background 0.15s ease",
                          whiteSpace: "nowrap",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "#fef2f2"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "#ffffff"; }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
