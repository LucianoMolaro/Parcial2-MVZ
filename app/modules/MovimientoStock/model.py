from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional

from sqlmodel import Field, Numeric, Relationship, SQLModel

from app.modules.Producto.model import Producto
from app.modules.UnidadMedida.model import UnidadMedida
from app.modules.Ingrediente.model import Ingrediente
from app.modules.Pedido.model import Pedido


class MovimientoStock(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    pedido_id: Optional[int] = Field(foreign_key="pedido.id")
    ingrediente_id: Optional[int] = Field(foreign_key="ingrediente.id", ondelete="SET NULL")
    producto_id: Optional[int] = Field(foreign_key="producto.id")
    stock_anterior: Decimal = Field(max_digits=12, decimal_places=6, sa_type=Numeric(12,6))
    cantidad: Decimal = Field(max_digits=12, decimal_places=6, sa_type=Numeric(12,6), gt=0)
    stock_nuevo: Decimal = Field(max_digits=12, decimal_places=6, sa_type=Numeric(12,6))
    unidad_medida_id: int = Field(foreign_key="unidadmedida.id")
    tipo: str = Field(default="DESCUENTO")

    ingrediente: Optional["Ingrediente"] = Relationship()
    producto: Optional["Producto"] = Relationship()
    unidad_medida: "UnidadMedida" = Relationship()
    pedido: Optional["Pedido"] = Relationship()

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))