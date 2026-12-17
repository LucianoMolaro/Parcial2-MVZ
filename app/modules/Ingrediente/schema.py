from decimal import Decimal
from typing import Optional

from sqlmodel import Field, SQLModel

from app.modules.Filtros.model import BaseFiltros
from app.modules.UnidadMedida.schema import UnidadMedidaRead

class IngredienteCreate(SQLModel):
    nombre: str
    precio: Decimal
    cantidad_presentacion: Decimal
    unidad_medida_id: int
    es_alergeno: bool

class IngredienteUpdate(SQLModel):
    id: int
    nombre: str
    precio: Decimal
    unidad_medida_id: int
    es_alergeno: bool
    stock_cantidad: float

class IngredienteRead(SQLModel):
    id: int
    nombre: str
    precio: Decimal
    cantidad_presentacion: Decimal
    es_alergeno: bool
    stock_cantidad: Decimal
    unidad_medida: UnidadMedidaRead 
    habilitado: bool

class IngredienteRemovidoRead(SQLModel):
    id: int
    nombre: str

class IngredienteReadReduce(SQLModel):
    id: int
    nombre: str

class IngredienteConsumo(SQLModel):
    ingrediente_id: int
    cantidad: Decimal
    unidad_medida_id: int
