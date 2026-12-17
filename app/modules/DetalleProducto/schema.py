from decimal import Decimal
from sqlmodel import SQLModel

from app.modules.Producto.schema import ProductoDetalles
from app.modules.Ingrediente.schema import IngredienteRemovidoRead


class DetalleProductoCreate(SQLModel):
    producto_id: int
    precio: Decimal
    cantidad: int
    removidos_ids: list[int]

class DetalleProductoRead(SQLModel):
    id: int
    pedido_id: int
    producto_id: int
    precio: Decimal
    cantidad: int
    removidos: list[IngredienteRemovidoRead]
    producto: ProductoDetalles


