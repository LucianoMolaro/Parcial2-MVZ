from datetime import datetime, timezone
from typing import Optional

from sqlmodel import Field, Relationship, SQLModel
from app.modules.EstadoPedido.model import EstadoPedido

class HistorialEstadoPedido(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

    pedido_id: int = Field(foreign_key="pedido.id", nullable=False)
    estado_desde_id: Optional[str] = Field(default=None, foreign_key="estadopedido.codigo")
    estado_hacia_id: str = Field(foreign_key="estadopedido.codigo", nullable=False)
    usuario_id: int = Field(foreign_key="usuario.id")

    estado_desde: Optional["EstadoPedido"] = Relationship(
        sa_relationship_kwargs={"foreign_keys": "[HistorialEstadoPedido.estado_desde_id]"}
    )
    estado_hacia: "EstadoPedido" = Relationship(
        sa_relationship_kwargs={"foreign_keys": "[HistorialEstadoPedido.estado_hacia_id]"}
    )

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))



