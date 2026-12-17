from typing import List
from sqlmodel import Session, select

from app.core.Repository import Repository
from app.modules.DetalleProducto.model import DetalleProducto   


class DetalleProductoRepository(Repository[DetalleProducto]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, DetalleProducto)

    def get_by_pedido(self, pedido_id: int) -> List[DetalleProducto]:
        return self._session.exec(
            select(DetalleProducto).where(DetalleProducto.pedido_id == pedido_id)
        ).all()

