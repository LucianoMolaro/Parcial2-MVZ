from decimal import Decimal
from typing import Optional
from sqlmodel import Field, Numeric, Relationship, SQLModel
from app.modules.UnidadMedida.model import UnidadMedida
from app.modules.Ingrediente.model import Ingrediente


class ProductoIngrediente(SQLModel, table=True):
    producto_id: Optional[int] = Field(default=None, foreign_key="producto.id", primary_key=True)
    ingrediente_id: Optional[int] = Field(default=None, foreign_key="ingrediente.id", primary_key=True)
    es_removible: bool = Field(default=False)
    cantidad: Decimal = Field(max_digits=12, decimal_places=6, sa_type=Numeric(12, 6))
    unidad_medida_id: int = Field(foreign_key="unidadmedida.id")

    unidad_medida: "UnidadMedida" = Relationship()
    ingrediente: "Ingrediente" = Relationship()

    


