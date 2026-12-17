from typing import TYPE_CHECKING, List, Optional
from sqlalchemy import asc, desc, func
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload

from app.modules.DetalleProducto.model import DetalleProducto
from app.modules.Filtros.model import TipoOrden
from app.modules.EstadoPedido.model import EstadoPedido
from app.core.Repository import Repository

from app.modules.Pedido.model import Pedido, PedidosFiltros
from app.modules.Usuario.model import Usuario
if TYPE_CHECKING:
    from app.core.UnitOfWork import UnitOfWork

class PedidoRepository(Repository[Pedido]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, Pedido)

    def get_filtrados(self, filtros: PedidosFiltros) -> List[Pedido]:
        query = select(Pedido).options(
            selectinload(Pedido.detalles_producto).selectinload(DetalleProducto.removidos),
            selectinload(Pedido.direccion_entrega),
        )

        if filtros.ordenFecha == TipoOrden.antiguos:
            query = query.order_by(asc(Pedido.created_at), asc(Pedido.id))
        else:
            query = query.order_by(desc(Pedido.created_at), desc(Pedido.id))

        if filtros.cliente:
            query = query.where(Pedido.usuario_id == filtros.cliente)

        if filtros.completados is not None:
            query = query.join(EstadoPedido).where(EstadoPedido.es_terminal == filtros.completados)

        if filtros.pagina is not None and filtros.pagina > 0:
            limit = 10
            offset = (filtros.pagina - 1) * limit
            query = query.offset(offset).limit(limit)

        return self._session.exec(query).all()

    def get_pedidos_usuario(self, current_user: Usuario, filtros: PedidosFiltros) -> List[Pedido]:
        stmt = select(Pedido).where(Pedido.usuario_id == current_user.id)
        if filtros.pagina is not None and filtros.pagina > 0:
            limit = 10
            offset = (filtros.pagina - 1) * limit
            stmt = stmt.offset(offset).limit(limit)

        if filtros.ordenFecha == TipoOrden.antiguos:
            stmt = stmt.order_by(asc(Pedido.created_at), asc(Pedido.id))
        else:
            stmt = stmt.order_by(desc(Pedido.created_at), desc(Pedido.id))

        return self._session.exec(stmt).all()

    def get_pedidos_usuario_totales(self, current_user: Usuario) -> int:
        statement = (
            select(func.count())
            .select_from(Pedido)
            .where(Pedido.usuario_id == current_user.id)
        )
        return self._session.exec(statement).one()
