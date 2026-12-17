from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import List, Optional
from sqlmodel import SQLModel

from app.modules.HistorialEstadoPedido.schema import HistorialEstadoPedidoRead
from app.modules.FormaPago.schema import FormaPagoRead
from app.modules.Usuario.schema import UsuarioRead, UsuarioReadReduce
from app.modules.DetalleProducto.schema import DetalleProductoCreate, DetalleProductoRead
from app.modules.DireccionEntrega.schema import DireccionRead

class PedidoCreate(SQLModel):
  forma_pago_codigo: str
  direccion_entrega_id: Optional[int] = None  
  codigo_descuento: Optional[str] = None
  notas: Optional[str] = None
  detalles_producto: list[DetalleProductoCreate]

class PedidoReadReduce(SQLModel):
    id: int
    created_at: datetime
    usuario: UsuarioReadReduce

class DetallePedidoUpdate(SQLModel):
    cantidad: int
    personalizacion: Optional[int] = None

class PedidoCambiarEstado(SQLModel):
    estado_pedido_codigo: str
    motivo: Optional[str] = None

class PedidoRead(SQLModel):
    id: int
    usuario_id: int
    forma_pago_codigo: str
    direccion_entrega: Optional[DireccionRead] = None
    estado_codigo: str
    subtotal: Decimal
    costo_envio: Decimal
    descuento: Decimal
    total: Decimal
    notas: Optional[str] = None
    created_at: Optional[datetime] = None
    # detalles_producto: list[DetalleProductoRead]
    init_point: Optional[str] = None
    usuario: UsuarioReadReduce
    forma_pago: FormaPagoRead

class PedidoCompletoRead(SQLModel):
    id: int 
    usuario_id: int
    forma_pago_codigo: str
    direccion_entrega: DireccionRead | None = None 
    estado_codigo: str
    subtotal: Decimal   
    costo_envio: Decimal
    descuento: Decimal
    total: Decimal  
    notas: str | None
    created_at: datetime 
    usuario: UsuarioReadReduce
    forma_pago: FormaPagoRead
    detalles_producto: list[DetalleProductoRead] 
    historial: list[HistorialEstadoPedidoRead]
    init_point: str | None = None 

