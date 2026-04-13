import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const s = io("http://localhost:8000", {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    s.on("connect", () => {
      console.log("✅ Socket connected:", s.id);
    });

    s.on("disconnect", () => {
      console.log("❌ Socket disconnected");
    });

    setSocket(s);

    return () => {
      s.removeAllListeners();
      s.disconnect();
    };
  }, []);

  const joinDashboard = (payload = { classCode: "GLOBAL" }) => {
    if (!socket) return;
    socket.emit("join_dashboard", payload);
  };

  const acknowledgeAlert = (alertId) => {
    setAlerts((prev) => prev.filter((a) => a.alert_id !== alertId));
  };

  const value = useMemo(
    () => ({
      socket,
      alerts,
      setAlerts,
      joinDashboard,
      acknowledgeAlert
    }),
    [socket, alerts]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}