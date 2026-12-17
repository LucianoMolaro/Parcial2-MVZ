from decimal import Decimal
from typing import Optional
from sqlmodel import SQLModel

from app.modules.UnidadMedida.schema import UnidadMedidaRead
from app.modules.Ingrediente.schema import IngredienteRead

class ProductoIngredienteRead(SQLModel):
    producto_id: int
    ingrediente_id: int
    unidad_medida_id: int
    es_removible: bool
    cantidad: Decimal

    unidad_medida: UnidadMedidaRead
    ingrediente: IngredienteRead