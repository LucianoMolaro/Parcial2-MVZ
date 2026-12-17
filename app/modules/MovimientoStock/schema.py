from datetime import datetime
from decimal import Decimal
from typing import Optional
from sqlmodel import SQLModel
from enum import Enum
from app.modules.UnidadMedida.schema import UnidadMedidaReduce
from app.modules.Pedido.schema import PedidoReadReduce
from app.modules.Producto.schema import ProductoReadReduce
from app.modules.Ingrediente.schema import IngredienteReadReduce

class TipoMovimiento(str, Enum):
    INGRESO = "INGRESO"
    EGRESO = "EGRESO"
    AJUSTE = "AJUSTE"
    DEVOLUCION = "DEVOLUCION"

class MovimientoStockRead(SQLModel):
    id: int
    stock_anterior: Decimal
    cantidad: Decimal
    stock_nuevo: Decimal
    created_at: datetime
    tipo: TipoMovimiento
    ingrediente: Optional[IngredienteReadReduce]
    pedido: Optional[PedidoReadReduce]
    producto: Optional[ProductoReadReduce]
    unidad_medida: UnidadMedidaReduce

class MovimientoIngrediente(SQLModel):
    ingrediente_id: int
    cantidad: Decimal 
    unidad_medida_id: int
    tipo: TipoMovimiento

class MovimientoProducto(SQLModel):
    producto_id: int
    cantidad: int
    tipo: TipoMovimiento

class MovimientoPedido(SQLModel):
    producto_id: Optional[int]
    ingrediente_id: Optional[int]
    cantidad: Decimal
    tipo: str
    pedido_id: int