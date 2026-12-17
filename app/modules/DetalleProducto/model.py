from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from sqlmodel import JSON, SMALLINT, BigInteger, Column, Field, Relationship, SQLModel

from app.modules.DetalleProductoIngrediente.model import DetalleProductoIngrediente
from app.modules.Producto.model import Producto
from app.modules.Ingrediente.model import Ingrediente




class DetalleProducto(SQLModel, table=True):
    id: Optional[int] = Field(default=None,sa_column=Column(BigInteger, primary_key=True, autoincrement=True))
    pedido_id: int = Field(foreign_key="pedido.id")
    producto_id: int = Field(foreign_key="producto.id")

    cantidad: int = Field(sa_type=SMALLINT)
    precio: Decimal = Field(max_digits=10, decimal_places=2)
    removidos: list["Ingrediente"] = Relationship(link_model=DetalleProductoIngrediente)
    producto: "Producto" = Relationship()

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    
