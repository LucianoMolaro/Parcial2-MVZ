
import uuid
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from app.modules.Pedido.service import DESCUENTOS
from app.core.WsManager import WsEvent, ws_manager
from app.core.deps import get_current_active_user
from app.modules import Rol
from app.modules.Usuario.model import Usuario


router = APIRouter(prefix="/ws")

# @router.websocket("/conectar")
# async def websocket_endpoint(websocket: WebSocket,user_id: int,connection_id: str):
#     await ws_manager.connect(websocket, user_id, connection_id)
#     try:
#         while True:
#             message = await websocket.receive()
#             if message["type"] == "websocket.disconnect":
#                 break
#     except HTTPException:
#         return 
    
#     finally:
#         await ws_manager.disconnect(user_id, connection_id)

@router.websocket("/conectar")
async def websocket_endpoint(websocket: WebSocket, user_id: int, connection_id: str):
    await ws_manager.connect(websocket, user_id, connection_id)

    try:
        while True:
            message = await websocket.receive_json()

            match message.get("event_type"):

                case "DESCUENTO":
                    codigo = message.get("data", "").strip().upper()

                    descuento = DESCUENTOS.get(codigo)

                    await websocket.send_json({
                        "event_type": "DESCUENTO",
                        "data": descuento
                    })

    except WebSocketDisconnect:
        print("error")
        pass

    finally:
        await ws_manager.disconnect(user_id, connection_id)



# @router.get("/mensaje", status_code=200)
# async def prueba():
#     rol = Rol("codigo", "nombre", "decripcion")
#     await ws_manager.send_to_all(
#     WsEvent(
#         event_type="hola",
#         data=rol
#     )
# )
#     return {"ok": True}