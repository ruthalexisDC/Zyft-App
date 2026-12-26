import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext.jsx";
import { API_ORIGIN } from "../config";

const SocketContext = createContext({
  onlineUserIds: new Set(),
  isUserOnline: () => false,
  lastActiveAt: new Map(),
  getActiveStatus: () => ({ online: false, lastActiveAt: null }),
});

const SOCKET_URL = API_ORIGIN;
const HEARTBEAT_INTERVAL_MS = 30_000; // 30 seconds
const ACTIVE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

export function SocketProvider({ children }) {
  const { user, authReady } = useAuth();
  const userId = user?._id?.toString() ?? null;

  const [onlineState, setOnlineState] = useState({
    userId: null,
    value: new Set(),
  });

  const [activityState, setActivityState] = useState({
    userId: null,
    value: new Map(),
  });

  const socketRef = useRef(null);
  const heartbeatRef = useRef(null);
  const isForegroundRef = useRef(true);

  // Expose presence data only for the current authenticated user.
  const onlineUserIds = useMemo(
    () =>
      authReady && onlineState.userId === userId
        ? onlineState.value
        : new Set(),
    [authReady, onlineState.userId, onlineState.value, userId],
  );

  const lastActiveAt = useMemo(
    () =>
      authReady && activityState.userId === userId
        ? activityState.value
        : new Map(),
    [authReady, activityState.userId, activityState.value, userId],
  );

  // Debug: log online users.
  useEffect(() => {
    console.log("🟢 Currently online:", Array.from(onlineUserIds));
  }, [onlineUserIds]);

  // Track document visibility.
  useEffect(() => {
    const handleVisibility = () => {
      const isVisible = document.visibilityState === "visible";
      isForegroundRef.current = isVisible;

      // Send an immediate heartbeat when the app returns to foreground.
      if (isVisible && socketRef.current?.connected) {
        socketRef.current.emit("presence:heartbeat");
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Connect and manage the authenticated user's socket.
  useEffect(() => {
    if (!authReady || !userId) return;

    const token = localStorage.getItem("token");
    const socket = io(SOCKET_URL, {
      auth: { token },
    });

    socketRef.current = socket;

    // Receive the current online-user snapshot.
    socket.on("presence:snapshot", ({ onlineUserIds: ids }) => {
      setOnlineState({
        userId,
        value: new Set(ids),
      });
    });

    // A user comes online.
    socket.on("presence:online", ({ userId: onlineId }) => {
      setOnlineState((prev) => {
        const next = prev.userId === userId ? new Set(prev.value) : new Set();

        next.add(onlineId);

        return {
          userId,
          value: next,
        };
      });

      setActivityState((prev) => {
        const next = prev.userId === userId ? new Map(prev.value) : new Map();

        next.set(onlineId, new Date().toISOString());

        return {
          userId,
          value: next,
        };
      });
    });

    // A user goes offline.
    socket.on("presence:offline", ({ userId: offlineId, lastSeen }) => {
      setOnlineState((prev) => {
        const next = prev.userId === userId ? new Set(prev.value) : new Set();

        next.delete(offlineId);

        return {
          userId,
          value: next,
        };
      });

      if (lastSeen) {
        setActivityState((prev) => {
          const next = prev.userId === userId ? new Map(prev.value) : new Map();

          next.set(offlineId, new Date(lastSeen).toISOString());

          return {
            userId,
            value: next,
          };
        });
      }
    });

    // Receive live active-timestamp updates.
    socket.on("presence:active", ({ userId: activeId, lastActiveAt: ts }) => {
      if (!ts) return;

      setActivityState((prev) => {
        const next = prev.userId === userId ? new Map(prev.value) : new Map();

        next.set(activeId, ts);

        return {
          userId,
          value: next,
        };
      });
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
    });

    // Send heartbeat while the app is in the foreground.
    const sendHeartbeat = () => {
      if (isForegroundRef.current && socket.connected) {
        socket.emit("presence:heartbeat");
      }
    };

    sendHeartbeat();

    heartbeatRef.current = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS);

    // Clean up socket and heartbeat on account change or unmount.
    return () => {
      socket.removeAllListeners();
      socket.disconnect();

      if (socketRef.current === socket) {
        socketRef.current = null;
      }

      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
    };
  }, [authReady, userId]);

  // Check whether a user is currently online.
  const isUserOnline = (targetUserId) =>
    onlineUserIds.has(targetUserId?.toString());

  // Get the online status and last active timestamp.
  const getActiveStatus = (targetUserId) => {
    const id = targetUserId?.toString();
    const online = onlineUserIds.has(id);
    const ts = lastActiveAt.get(id) || null;

    return {
      online,
      lastActiveAt: ts,
    };
  };

  return (
    <SocketContext.Provider
      value={{
        onlineUserIds,
        isUserOnline,
        lastActiveAt,
        getActiveStatus,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSocket = () => useContext(SocketContext);
