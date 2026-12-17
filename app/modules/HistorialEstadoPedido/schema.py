from datetime import datetime
from typing import Optional

from sqlmodel import SQLModel

from app.modules.EstadoPedido.schema import EstadoPedidoRead


class HistorialEstadoPedidoRead(SQLModel):
    estado_desde: Optional[EstadoPedidoRead] = None
    estado_hacia: EstadoPedidoRead
    created_at: datetime 