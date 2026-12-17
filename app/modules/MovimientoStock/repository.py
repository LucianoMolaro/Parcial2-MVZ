from sqlmodel import Session, select

from app.modules.MovimientoStock.model import MovimientoStock
from app.core.Repository import Repository


class MovimientosRepository(Repository[MovimientoStock]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, MovimientoStock)

    def get_by_pedido(self, pedido_id: int):
        return self._session.exec(select(self._model).where(self._model.pedido_id == pedido_id))