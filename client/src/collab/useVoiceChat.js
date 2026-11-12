import { useState, useEffect, useRef, useCallback } from "react";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

/**
 * WebRTC Mesh Voice Chat Hook for multi-user real-time voice calls
 * @param {{ socket: object, roomId: string, currentUser: object }}
 */
export const useVoiceChat = ({ socket, roomId, currentUser }) => {
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [voiceUsers, setVoiceUsers] = useState([]);
  const [speakingUsers, setSpeakingUsers] = useState(new Set());
  const [roomVoiceCount, setRoomVoiceCount] = useState(0);
  const [callError, setCallError] = useState(null);

  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map()); // peerSocketId -> RTCPeerConnection
  const audioElementsRef = useRef(new Map()); // peerSocketId -> HTMLAudioElement
  const candidateQueuesRef = useRef(new Map()); // peerSocketId -> RTCIceCandidate[]
  const audioContextRef = useRef(null);
  const analyserIntervalRef = useRef(null);

  // Helper to remove and clean up a single peer connection
  const cleanupPeer = useCallback((peerSocketId) => {
    const pc = peersRef.current.get(peerSocketId);
    if (pc) {
      pc.close();
      peersRef.current.delete(peerSocketId);
    }

    const audioEl = audioElementsRef.current.get(peerSocketId);
    if (audioEl) {
      audioEl.srcObject = null;
      audioEl.pause();
      audioEl.remove();
      audioElementsRef.current.delete(peerSocketId);
    }

    candidateQueuesRef.current.delete(peerSocketId);

    setVoiceUsers((prev) => prev.filter((u) => u.socketId !== peerSocketId));
    setSpeakingUsers((prev) => {
      const next = new Set(prev);
      next.delete(peerSocketId);
      return next;
    });
  }, []);

  // Helper to create an RTCPeerConnection for a given peer
  const createPeerConnection = useCallback(
    (peerSocketId) => {
      if (peersRef.current.has(peerSocketId)) {
        peersRef.current.get(peerSocketId).close();
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current.set(peerSocketId, pc);
      candidateQueuesRef.current.set(peerSocketId, []);

      // Add local audio tracks to peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      // Handle ICE Candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit("voice-signal", {
            to: peerSocketId,
            signal: { type: "candidate", candidate: event.candidate },
          });
        }
      };

      // Handle remote incoming audio stream
      pc.ontrack = (event) => {
        let audioEl = audioElementsRef.current.get(peerSocketId);
        if (!audioEl) {
          audioEl = document.createElement("audio");
          audioEl.autoplay = true;
          audioEl.muted = isDeafened;
          document.body.appendChild(audioEl);
          audioElementsRef.current.set(peerSocketId, audioEl);
        }
        audioEl.srcObject = event.streams[0];
        audioEl.play().catch((err) => {
          console.warn("[Voice] Audio play error (browser autoplay policy):", err);
        });
      };

      // Handle connection state changes
      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === "disconnected" ||
          pc.connectionState === "failed" ||
          pc.connectionState === "closed"
        ) {
          cleanupPeer(peerSocketId);
        }
      };

      return pc;
    },
    [socket, isDeafened, cleanupPeer]
  );

  // Setup Voice Activity Detection (Speaking Indicator) on local audio stream
  const setupVoiceActivityDetection = useCallback(
    (stream) => {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;

        const audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.4;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let wasSpeaking = false;

        analyserIntervalRef.current = setInterval(() => {
          if (!localStreamRef.current || !socket || !roomId) return;

          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          // Volume threshold for speech detection
          const isSpeakingNow = avg > 14 && !isMuted;

          if (isSpeakingNow !== wasSpeaking) {
            wasSpeaking = isSpeakingNow;
            socket.emit("voice-speaking", { roomId, isSpeaking: isSpeakingNow });

            setSpeakingUsers((prev) => {
              const next = new Set(prev);
              if (isSpeakingNow) {
                next.add(socket.id);
              } else {
                next.delete(socket.id);
              }
              return next;
            });
          }
        }, 120);
      } catch (err) {
        console.warn("[Voice] AudioContext speaking detection warning:", err);
      }
    },
    [socket, roomId, isMuted]
  );

  // Join the voice call
  const joinVoice = useCallback(async () => {
    if (!socket || !roomId) return;
    setCallError(null);

    try {
      // 1. Request microphone access with echo cancellation, noise suppression & mono speech
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });

      localStreamRef.current = stream;
      setIsInCall(true);
      setIsMuted(false);

      // 2. Setup speaking indicator detector
      setupVoiceActivityDetection(stream);

      // 3. Inform server to join voice room
      socket.emit("voice-join", { roomId });
    } catch (err) {
      console.error("[Voice] Microphone access error:", err);
      const msg =
        err.name === "NotAllowedError" || err.name === "PermissionDeniedError"
          ? "Microphone access was denied. Please allow microphone permissions in your browser."
          : err.name === "NotFoundError"
          ? "No microphone found on this device."
          : `Failed to join voice call: ${err.message}`;
      setCallError(msg);
      setIsInCall(false);
    }
  }, [socket, roomId, setupVoiceActivityDetection]);

  // Leave the voice call
  const leaveVoice = useCallback(() => {
    // Stop local microphone stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    // Stop speaking detection
    if (analyserIntervalRef.current) {
      clearInterval(analyserIntervalRef.current);
      analyserIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    // Close all peer connections
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();

    // Remove all remote audio elements
    audioElementsRef.current.forEach((el) => {
      el.srcObject = null;
      el.pause();
      el.remove();
    });
    audioElementsRef.current.clear();
    candidateQueuesRef.current.clear();

    if (socket && roomId) {
      socket.emit("voice-leave", { roomId });
    }

    setIsInCall(false);
    setIsMuted(false);
    setIsDeafened(false);
    setVoiceUsers([]);
    setSpeakingUsers(new Set());
    setCallError(null);
  }, [socket, roomId]);

  // Toggle Mute / Unmute
  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextMuted = !isMuted;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMuted(nextMuted);

    if (socket && roomId) {
      socket.emit("voice-mute-toggle", { roomId, isMuted: nextMuted });
    }

    if (nextMuted) {
      setSpeakingUsers((prev) => {
        const next = new Set(prev);
        if (socket) next.delete(socket.id);
        return next;
      });
    }
  }, [isMuted, socket, roomId]);

  // Toggle Deafen / Hear
  const toggleDeafen = useCallback(() => {
    const nextDeafened = !isDeafened;
    audioElementsRef.current.forEach((el) => {
      el.muted = nextDeafened;
    });
    setIsDeafened(nextDeafened);
  }, [isDeafened]);

  // Attach Socket Signaling Listeners
  useEffect(() => {
    if (!socket) return;

    // 1. Initial list of users currently in call received after join
    const handleVoiceAllUsers = async (existingUsers) => {
      const peersList = existingUsers.filter((u) => u.socketId !== socket.id);
      setVoiceUsers(existingUsers);

      // The newly joined client initiates WebRTC offers to all existing peers
      for (const peer of peersList) {
        try {
          const pc = createPeerConnection(peer.socketId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);

          socket.emit("voice-signal", {
            to: peer.socketId,
            signal: { type: "offer", sdp: offer },
          });
        } catch (err) {
          console.error(`[Voice] Error creating offer to ${peer.socketId}:`, err);
        }
      }
    };

    // 2. Another user joined voice
    const handleVoiceUserJoined = (voiceUser) => {
      setVoiceUsers((prev) => {
        const exists = prev.some((u) => u.socketId === voiceUser.socketId);
        if (exists) return prev;
        return [...prev, voiceUser];
      });
    };

    // 3. WebRTC Signal Exchange (Offer, Answer, Candidate)
    const handleVoiceSignal = async ({ from, signal, user }) => {
      try {
        if (signal.type === "offer") {
          const pc = createPeerConnection(from);
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

          // Flush any queued ICE candidates for this peer
          const queued = candidateQueuesRef.current.get(from) || [];
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          candidateQueuesRef.current.set(from, []);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          socket.emit("voice-signal", {
            to: from,
            signal: { type: "answer", sdp: answer },
          });

          if (user) {
            setVoiceUsers((prev) => {
              const exists = prev.some((u) => u.socketId === from);
              if (exists) return prev;
              return [
                ...prev,
                {
                  socketId: from,
                  userId: user.userId || from,
                  displayName: user.displayName || "Participant",
                  color: user.color || "#10b981",
                  isMuted: false,
                },
              ];
            });
          }
        } else if (signal.type === "answer") {
          const pc = peersRef.current.get(from);
          if (pc) {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            const queued = candidateQueuesRef.current.get(from) || [];
            for (const cand of queued) {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            }
            candidateQueuesRef.current.set(from, []);
          }
        } else if (signal.type === "candidate") {
          const pc = peersRef.current.get(from);
          if (pc && pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            const queue = candidateQueuesRef.current.get(from) || [];
            queue.push(signal.candidate);
            candidateQueuesRef.current.set(from, queue);
          }
        }
      } catch (err) {
        console.error(`[Voice] Signal processing error from ${from}:`, err);
      }
    };

    // 4. Remote user left voice
    const handleVoiceUserLeft = ({ socketId }) => {
      cleanupPeer(socketId);
    };

    // 5. Remote user toggled mute
    const handleVoiceUserMuted = ({ socketId, isMuted: mutedState }) => {
      setVoiceUsers((prev) =>
        prev.map((u) => (u.socketId === socketId ? { ...u, isMuted: mutedState } : u))
      );
      if (mutedState) {
        setSpeakingUsers((prev) => {
          const next = new Set(prev);
          next.delete(socketId);
          return next;
        });
      }
    };

    // 6. Speaking status change from peer
    const handleVoiceUserSpeaking = ({ socketId, isSpeaking: speakingState }) => {
      setSpeakingUsers((prev) => {
        const next = new Set(prev);
        if (speakingState) {
          next.add(socketId);
        } else {
          next.delete(socketId);
        }
        return next;
      });
    };

    // 7. General room voice status (count of active voice members)
    const handleVoiceRoomStatus = ({ count, users }) => {
      setRoomVoiceCount(count || 0);
      if (users && users.length > 0 && isInCall) {
        setVoiceUsers(users);
      }
    };

    socket.on("voice-all-users", handleVoiceAllUsers);
    socket.on("voice-user-joined", handleVoiceUserJoined);
    socket.on("voice-signal", handleVoiceSignal);
    socket.on("voice-user-left", handleVoiceUserLeft);
    socket.on("voice-user-muted", handleVoiceUserMuted);
    socket.on("voice-user-speaking", handleVoiceUserSpeaking);
    socket.on("voice-room-status", handleVoiceRoomStatus);

    return () => {
      socket.off("voice-all-users", handleVoiceAllUsers);
      socket.off("voice-user-joined", handleVoiceUserJoined);
      socket.off("voice-signal", handleVoiceSignal);
      socket.off("voice-user-left", handleVoiceUserLeft);
      socket.off("voice-user-muted", handleVoiceUserMuted);
      socket.off("voice-user-speaking", handleVoiceUserSpeaking);
      socket.off("voice-room-status", handleVoiceRoomStatus);
    };
  }, [socket, isInCall, createPeerConnection, cleanupPeer]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      leaveVoice();
    };
  }, [leaveVoice]);

  return {
    isInCall,
    isMuted,
    isDeafened,
    voiceUsers,
    speakingUsers,
    roomVoiceCount,
    callError,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleDeafen,
  };
};

export default useVoiceChat;
