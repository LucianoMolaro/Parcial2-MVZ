from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING, Optional
from sqlmodel import Field, Relationship, SQLModel

from app.modules.Filtros.model import BaseFiltros
from app.modules.EstadoPedido.model import EstadoPedido
from app.modules.FormaPago.model import FormaPago
from app.modules.Pago.model import Pago
from app.modules.DireccionEntrega.model import DireccionEntrega
if TYPE_CHECKING:
    from app.modules.DetalleProducto.model import DetalleProducto
    from app.modules.HistorialEstadoPedido.model import HistorialEstadoPedido
    from app.modules.Usuario.model import Usuario


class Pedido(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

    usuario_id: int = Field(foreign_key="usuario.id")
    forma_pago_codigo: str = Field(foreign_key="formapago.codigo", max_length=20)
    direccion_entrega_id: Optional[int] = Field(default=None, foreign_key="direccionentrega.id")
    estado_codigo: Optional[str] = Field(default="PENDIENTE", foreign_key="estadopedido.codigo", max_length=20)
    pago_id: Optional[int]=Field(default=None, foreign_key="pago.id")

    subtotal: Decimal = Field(max_digits=10, decimal_places=2)
    descuento: Decimal = Field(max_digits=10, decimal_places=2, default=0)
    costo_envio: Decimal = Field(max_digits=10, decimal_places=2, default=50)
    total: Decimal = Field(max_digits=10, decimal_places=2)
    notas: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    pago: Optional["Pago"] = Relationship(sa_relationship_kwargs={"lazy": "selectin"})
    usuario: Optional["Usuario"] = Relationship()
    forma_pago: Optional["FormaPago"] = Relationship()
    direccion_entrega: Optional["DireccionEntrega"] = Relationship()
    estado_pedido: Optional["EstadoPedido"] = Relationship()
    detalles_producto: list["DetalleProducto"] = Relationship(sa_relationship_kwargs={"cascade": "all, delete-orphan", "lazy": "selectin"})
    historial: list["HistorialEstadoPedido"] = Relationship(sa_relationship_kwargs={"cascade": "all, delete-orphan", "lazy": "selectin"})


class PedidosFiltros(BaseFiltros):
    cliente: Optional[int] = None 
    completados: Optional[bool] = None
