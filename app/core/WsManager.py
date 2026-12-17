"""
WebSocket Manager para FastAPI
Gestiona conexiones, eventos y comunicación en tiempo real entre servidor y clientes
"""

from fastapi import HTTPException, WebSocket, WebSocketDisconnect
from typing import Dict, Optional, Set, Callable, Any, List
import json
import asyncio
from datetime import datetime
import logging

from fastapi.encoders import jsonable_encoder

logger = logging.getLogger(__name__)


class WsEvent:
    """Modelo para eventos de WebSocket"""
    
    def __init__(self, event_type: str, data: Any = None):
        self.event_type = event_type
        self.data = data
    
    def to_dict(self) -> Dict:
        return {
            "event_type": self.event_type,
            "data": self.data,
        }
    
    def to_json(self) -> str:
        """Convierte el evento a JSON"""
        return json.dumps(self.to_dict())


class WsConnection:    
    def __init__(self, websocket: WebSocket, connection_id: str):
        self.websocket = websocket
        self.connection_id = connection_id
        self.connected = False

    async def send(self, data: Any, event_type: str):
        event = WsEvent(event_type, data)
        print("ENVIANDO WS:", event.to_dict())
        await self.websocket.send_json(event.to_dict())
        print("WS ENVIADO CORRECTAMENTE")

         
    
    # async def receive_text(self) -> str:
    #     """Recibe texto del cliente"""
    #     return await self.websocket.receive_text()
    
    # def join_room(self, room: str):
    #     """Agrega el cliente a una sala"""
    #     self.rooms.add(room)
    
    # def leave_room(self, room: str):
    #     """Remueve el cliente de una sala"""
    #     self.rooms.discard(room)
    
    # def leave_all_rooms(self):
    #     """Remueve el cliente de todas las salas"""
    #     self.rooms.clear()


class WsManager:

    def __init__(self):
        self.active_connections: Dict[int, set[WsConnection]] = {}
        self.rooms: Dict[str, Set[int]] = {}
        self.event_handlers: Dict[str, List[Callable]] = {}

    
    # ==================== Gestión de Conexiones ====================
    
    async def connect(self, websocket: WebSocket, user_id: int, connection_id: str) -> WsConnection:
        """Registra una nueva conexión WebSocket"""
        try:
            await websocket.accept()
            if user_id not in self.active_connections:
                self.active_connections[user_id] = set()

            connection = WsConnection(websocket, connection_id)
            connection.connected = True
            self.active_connections[user_id].add(connection)

            print(self.active_connections.get(user_id))

            print("ID MANAGER CONNECT:", id(self))
            print("CONEXIONES:", self.active_connections)
            return connection
        
        except Exception as e:
            logger.error(f"Error conectando usuario {connection_id}: {str(e)}")
            raise
    
    async def disconnect(self, user_id: int, connection_id: str):
        """Desconecta una conexión"""

        connections = self.active_connections.get(user_id)
        if not connections:
            return
        connection = next((conn for conn in connections if conn.connection_id == connection_id), None)
        if connection:
            connections.remove(connection)
        if not connections:
            del self.active_connections[user_id]
            
    async def disconnect_user(self, user_id: int):
        connections = self.active_connections.pop(user_id, set())

        for connection in connections:
            try:
                await connection.websocket.close()
            except Exception:
                pass

    async def send_to_user(self, user_id: int, data: any, event_type: str):
        conexiones = self.active_connections.get(user_id)
        message = jsonable_encoder(data)
        if not conexiones:
            return

        for conn in list(conexiones):
            try:
                await conn.send(message, event_type)
            except:
                await self.disconnect(user_id, conn.connection_id)
            
    # def get_connection(self, user_id: int, connection_id: str) -> WsConnection:
    #     """Obtiene una conexión específica de un Usuario por su ID"""
        
    #     try:
    #         conexiones = self.active_connections.get(user_id)
    #         for con in conexiones:
    #             if(con.connection_id==connection_id):
    #                 return con
    #         raise FileNotFoundError("Hubo un problema con sus conexiones")
    #     except:
    #         raise Exception("No existe la conexion por favvor refresque la pagina")

    # def get_all_connections(self, user_id: str) -> WsConnection:
    #         """Obtiene las conexiónes por ID de Usuario"""
    #         return self.active_connections.get(user_id)

    async def broadcast(self, data: Any, event_type: str):
        print("enviando: ", data)
        message = jsonable_encoder(data)
        for user_id, connections in list(self.active_connections.items()):
            for conn in list(connections):
                try:
                    await conn.send(message, event_type)
                except Exception as e:
                    logger.warning(f"Conexión {conn.connection_id} caída: {e}")
                    await self.disconnect(user_id, conn.connection_id)

    # def get_all_connections(self) -> List[str]:
    #     """Obtiene lista de IDs de todos los clientes conectados"""
    #     return list(self.active_connections.keys())
    
    # def get_connection_count(self) -> int:
    #     """Obtiene el número total de conexiones activas"""
    #     return len(self.active_connections)
    
    # ==================== Gestión de Salas ====================
    
    # async def join_room(self, client_id: str, room: str):
    #     """Agrega un cliente a una sala"""
    #     if client_id not in self.active_connections:
    #         return False
        
    #     if room not in self.rooms:
    #         self.rooms[room] = set()
        
    #     self.rooms[room].add(client_id)
    #     self.active_connections[client_id].join_room(room)
    #     logger.info(f"Cliente {client_id} unido a sala: {room}")
    #     return True
    
    # async def leave_room(self, client_id: str, room: str):
    #     """Remueve un cliente de una sala"""
    #     if room in self.rooms:
    #         self.rooms[room].discard(client_id)
    #         if not self.rooms[room]:
    #             del self.rooms[room]
        
    #     if client_id in self.active_connections:
    #         self.active_connections[client_id].leave_room(room)
    #         logger.info(f"Cliente {client_id} salió de sala: {room}")
    
    # def get_room_clients(self, room: str) -> List[str]:
    #     """Obtiene lista de clientes en una sala"""
    #     return list(self.rooms.get(room, set()))
    
    # def get_client_rooms(self, client_id: str) -> Set[str]:
    #     """Obtiene las salas a las que pertenece un cliente"""
    #     if client_id in self.active_connections:
    #         return self.active_connections[client_id].rooms
    #     return set()
    
    # ==================== Envío de Eventos ====================
    
    # async def send_to_client(self, client_id: str, event: WsEvent):
    #     """Envía un evento a un cliente específico"""
    #     connection = self.get_connection(client_id)
    #     if connection and connection.connected:
    #         await connection.send(event)
    
    # async def send_to_room(self, room: str, event: WsEvent, exclude_sender: bool = False):
    #     """Envía un evento a todos los clientes en una sala"""
    #     clients = self.get_room_clients(room)
    #     for client_id in clients:
    #         if exclude_sender and client_id == event.sender_id:
    #             continue
    #         await self.send_to_client(client_id, event)
    
    # async def send_to_all(self, event: WsEvent, exclude_sender: bool = False):
    #     """Envía un evento a todos los clientes conectados"""
    #     for client_id in list(self.active_connections.keys()):
    #         if exclude_sender and client_id == event.sender_id:
    #             continue
    #         await self.send_to_client(client_id, event)
    

    # async def send_to_multiple(self, client_ids: List[str], event: WsEvent):
    #     """Envía un evento a múltiples clientes específicos"""
    #     for client_id in client_ids:
    #         await self.send_to_client(client_id, event)

    
    # ==================== Gestión de Handlers ====================
    
    # def on_event(self, event_type: str, handler: Callable):
    #     """Registra un handler para un tipo de evento específico"""
    #     if event_type not in self.event_handlers:
    #         self.event_handlers[event_type] = []
    #     self.event_handlers[event_type].append(handler)
    
    # def on_connection(self, handler: Callable):
    #     """Registra un handler para cuando un cliente se conecta"""
    #     self.connection_handlers.append(handler)
    
    # def on_disconnection(self, handler: Callable):
    #     """Registra un handler para cuando un cliente se desconecta"""
    #     self.disconnection_handlers.append(handler)
    
    # async def handle_event(self, client_id: str, event: WsEvent):
    #     """Ejecuta los handlers registrados para un evento"""
    #     handlers = self.event_handlers.get(event.event_type, [])
    #     for handler in handlers:
    #         try:
    #             if asyncio.iscoroutinefunction(handler):
    #                 await handler(client_id, event)
    #             else:
    #                 handler(client_id, event)
    #         except Exception as e:
    #             logger.error(f"Error ejecutando handler para {event.event_type}: {str(e)}")
    
    # ==================== Procesamiento de Mensajes ====================
    
    # async def process_message(self, client_id: str, message: str) -> WsEvent:
    #     """Procesa un mensaje recibido del cliente"""
    #     try:
    #         data = json.loads(message)
    #         event = WsEvent(
    #             event_type=data.get("event_type"),
    #             data=data.get("data"),
    #             sender_id=client_id
    #         )
    #         return event
    #     except json.JSONDecodeError:
    #         logger.error(f"Error decodificando mensaje de {client_id}")
    #         return None
    
    # ==================== Listener Principal ====================
    
    # async def listen(self, client_id: str):
    #     """
    #     Escucha mensajes de un cliente y ejecuta los handlers apropiados
    #     Debe ejecutarse en un loop asyncio para cada cliente
    #     """
    #     connection = self.get_connection(client_id)
    #     if not connection:
    #         return
        
    #     try:
    #         while connection.connected:
    #             try:
    #                 message = await connection.receive_text()
    #                 event = await self.process_message(client_id, message)
                    
    #                 if event:
    #                     await self.handle_event(client_id, event)
                
    #             except WebSocketDisconnect:
    #                 await self.disconnect(client_id)
    #                 break
    #             except Exception as e:
    #                 logger.error(f"Error recibiendo mensaje de {client_id}: {str(e)}")
    #                 await self.disconnect(client_id)
    #                 break
        
    #     finally:
    #         await self.disconnect(client_id)
    
    # ==================== Utilidades ====================
    
    # def get_stats(self) -> Dict:
    #     """Obtiene estadísticas del gestor de WebSockets"""
    #     return {
    #         "total_connections": self.get_connection_count(),
    #         "total_rooms": len(self.rooms),
    #         "connected_clients": self.get_all_connections(),
    #         "rooms_info": {
    #             room: {
    #                 "client_count": len(clients),
    #                 "clients": list(clients)
    #             }
    #             for room, clients in self.rooms.items()
    #         }
    #     }
    
    # async def broadcast_stats(self):
    #     """Envía estadísticas a todos los clientes"""
    #     stats = self.get_stats()
    #     event = WsEvent(
    #         event_type="server_stats",
    #         data=stats
    #     )
    #     await self.send_to_all(event)

# Instancia global del manager
ws_manager = WsManager()


# ==================== Funciones Helper ====================

async def get_ws_manager() -> WsManager:
    """Dependencia de FastAPI para inyectar el WsManager"""
    return ws_manager
