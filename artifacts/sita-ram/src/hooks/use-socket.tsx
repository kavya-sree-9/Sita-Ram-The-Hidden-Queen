import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./use-auth";
import { useToast } from "./use-toast";
import { useLocation } from "wouter";

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!user || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const newSocket = io("/", {
      path: "/api/socket.io",
      auth: { token },
    });

    newSocket.on("connect", () => {
      setIsConnected(true);
      newSocket.emit("joinUserRoom", { token });
    });

    newSocket.on("disconnect", () => {
      setIsConnected(false);
    });

    newSocket.on("friendInvite", (data: { fromUsername: string; roomCode: string }) => {
      toast({
        title: `⚔️ ${data.fromUsername} invited you to battle!`,
        description: `Room code: ${data.roomCode} — tap to join`,
        duration: 10000,
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.off("friendInvite");
      newSocket.disconnect();
    };
  }, [user, token]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
