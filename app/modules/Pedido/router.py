from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.modules.HistorialEstadoPedido.schema import HistorialEstadoPedidoRead
from app.modules.EstadoPedido.schema import EstadoPedidoRead
from app.modules.Pedido.model import PedidosFiltros
from app.core.deps import get_current_active_user, get_uow, require_role
from app.core.UnitOfWork import UnitOfWork
from app.core.WsManager import ws_manager
from app.modules.Usuario.model import Usuario
from app.modules.Pedido.schema import PedidoCambiarEstado, PedidoCreate, PedidoRead
from app.modules.Pedido import service as pedido_service

router = APIRouter(prefix="/pedidos", tags=["Pedidos"])


def _get_roles(uow: UnitOfWork, usuario_id: int) -> list[str]:
    return uow.usuario_roles.get_codigos_by_usuario(usuario_id)


@router.get("/", response_model=List[PedidoRead])
def listar_pedidos(
    uow: UnitOfWork = Depends(get_uow),
    # _=Depends(require_role(["ADMIN", "PEDIDOS"])),
):
    return uow.pedidos.get_all()


@router.get("/filtrados", response_model=List[PedidoRead])
def listar_pedidos(
    filtros: PedidosFiltros = Depends(),
    uow: UnitOfWork = Depends(get_uow),
    # _=Depends(require_role(["ADMIN", "PEDIDOS"])),
):
    return pedido_service.get_filtrados(uow, filtros)

@router.get("/filtrados", response_model=List[PedidoRead])
def cantidad_pedidos(
    uow: UnitOfWork = Depends(get_uow),
    # _=Depends(require_role(["ADMIN", "PEDIDOS"])),
):
    return uow.pedidos.get_total_registros()


@router.get("/usuario", response_model=List[PedidoRead])
def listar_pedidos_usuario(
    uow: UnitOfWork = Depends(get_uow),
    current_user: Usuario = Depends(get_current_active_user),
):
    return uow.pedidos.get_pedidos_usuario(current_user)

@router.get("/estados", response_model= list[EstadoPedidoRead], status_code=status.HTTP_200_OK)
def get_estados_pedidos(
    uow: UnitOfWork = Depends(get_uow)
):
    return uow.estados_pedido.get_all()

@router.get("/historial", response_model= list[HistorialEstadoPedidoRead], status_code=status.HTTP_200_OK)
def get_estados_pedidos(
    uow: UnitOfWork = Depends(get_uow)
):
    return uow.historial.get_all()


@router.get("/{id}", response_model=PedidoRead)
def obtener_pedido(
    id: int,
    uow: UnitOfWork = Depends(get_uow),
    current_user: Usuario = Depends(get_current_active_user),
):
    pedido = pedido_service.get_by_id(uow, id)
    roles = _get_roles(uow, current_user.id)
    if pedido.usuario_id != current_user.id and not any(r in ["ADMIN", "PEDIDOS"] for r in roles):
        raise HTTPException(status_code=403, detail="Sin permiso para ver este pedido")
    return pedido


@router.post("/crear", status_code=201)
async def crear_pedido(
    datos: PedidoCreate,
    uow: UnitOfWork = Depends(get_uow),
    current_user: Usuario = Depends(get_current_active_user),
):
    pedido, init_point = await pedido_service.crear_pedido(uow, datos, current_user.id)

    respuesta = PedidoRead.model_validate(pedido, from_attributes=True)
    respuesta.init_point = init_point
    return respuesta


@router.patch("/avanzar-estado/{pedido_id}", response_model=PedidoRead)
async def cambiar_estado(
    pedido_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _ = Depends(require_role(["ADMIN", "PEDIDOS"])),
):
    return await pedido_service.avanzar_estado(uow, pedido_id)




@router.delete("/cancelar/{pedido_id}", status_code=204)
async def cancelar_pedido(
    pedido_id: int,
    uow: UnitOfWork = Depends(get_uow),
    current_user: Usuario = Depends(get_current_active_user),
    _=Depends(require_role(["ADMIN", "PEDIDOS", "CLIENTE"])),
):
    return await pedido_service.cancelar_pedido(uow, pedido_id, current_user)

