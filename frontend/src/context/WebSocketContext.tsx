/**
 * WebSocketProvider
 * Provider de React para el WsManager de FastAPI
 * Gestiona conexión, salas, envío y recepción de eventos en tiempo real
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useRef,
} from "react";
import { estados, WsContextType, WsEvent } from "../models/WebSockets";
import { useAuthUser } from "./AuthContext";
import { v4 as uuidv4 } from 'uuid';
import { Usuario } from "../models/Usuario";
import { useQueryClient } from "@tanstack/react-query";


const WsContext = createContext<WsContextType | null>(null);

// ==================== Provider ====================

// export interface WebSocketProviderProps {
//   children: ReactNode;
//   autoConnectUrl?: string;
//   autoConnectClientId?: string;
//   reconnect?: boolean;
//   reconnectDelay?: number;
//   maxReconnectAttempts?: number;
// }


export function WebSocketProvider({ children }: { children: ReactNode }){

  const { user } = useAuthUser()
  const queryClient = useQueryClient()
  const[lastEvent,setLastEvent]=useState<WsEvent | null>(null)
  const [estadoWs, setEstadoWs] = useState(estados.DESCONECTADO)  
  const wsRef = useRef<WebSocket | null>(null)

  // ==================== Auto-connect ====================


  useEffect(()=>{
    if (lastEvent?.event_type.startsWith("PRODUCTO")){
      queryClient.invalidateQueries({queryKey: ["productos"]})
    }
    else if (lastEvent?.event_type.startsWith("PEDIDO")){
      queryClient.invalidateQueries({queryKey: ["pedidos"]})
    }
    else if (lastEvent?.event_type.startsWith("INGREDIENTE")){
      queryClient.invalidateQueries({queryKey: ["ingredientes"]})
    }
    else if (lastEvent?.event_type.startsWith("CATEGORIA")){
      queryClient.invalidateQueries({queryKey: ["categorias"]})
    }
    
  }, [lastEvent])

  useEffect(() => {
    if (!user) return;
    const uuid = uuidv4();

    const ws = new WebSocket(
      `ws://localhost:8000/ws/conectar?user_id=${user.id}&connection_id=${uuid}`
    );
    wsRef.current = ws

    ws.onopen = () => {
      console.log("CONECTADO")
      setEstadoWs(estados.CONECTADO);
    };

    ws.onmessage = (event) => {
      const message: WsEvent = JSON.parse(event.data);
      console.log("mensaje", message)
      setLastEvent(message);
    };

    ws.onclose = () => {
      setEstadoWs(estados.DESCONECTADO);
    };

    return () => {
      console.log("CERRANDO:", uuid);
      ws.close();
    };
  }, [user]);

  const send = (mensaje: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(mensaje));
    }
  };


  return <WsContext.Provider value={{ lastEvent, estadoWs , send }}>{children}</WsContext.Provider>;
}

// ==================== Hook principal ====================

export function useWebSocket(): WsContextType{
  const ctx = useContext(WsContext);
  if (!ctx) throw new Error("useWebSocket debe usarse dentro de <WebSocketProvider>");
  return ctx;
}

// ==================== Hooks derivados ====================

// export function useWsEvent(eventType: string, handler: EventHandler): void {
//   const { onEvent } = useWebSocket();
//   useEffect(() => {
//     const unsubscribe = onEvent(eventType, handler);
//     return unsubscribe;
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [eventType, onEvent]);
// }

// export function useWsStatus(): Pick<WsContextValue, "status" | "clientId" | "lastError"> {
//   const { status, clientId, lastError } = useWebSocket();
//   return { status, clientId, lastError };
// }

// export function useWsSend(): { send: WsContextValue["send"]; isConnected: boolean } {
//   const { send, status } = useWebSocket();
//   return { send, isConnected: status === "connected" };
// }

// export function useWsRoom(room: string): void {
//   const { joinRoom, leaveRoom, status } = useWebSocket();
//   useEffect(() => {
//     if (status !== "connected") return;
//     joinRoom(room);
//     return () => leaveRoom(room);
//   }, [room, status, joinRoom, leaveRoom]);
// }