from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional
from sqlmodel import Field, Numeric, Relationship, SQLModel

from app.modules.Filtros.model import BaseFiltros
from app.modules.UnidadMedida.model import UnidadMedida

class Ingrediente(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

    #Atributos
    nombre: str
    precio: Decimal = Field(max_digits=10, decimal_places=2)
    cantidad_presentacion: Decimal = Field(max_digits=10, decimal_places=2)
    es_alergeno: bool = Field(default=False)
    es_removible: bool = Field(default=False)
    stock_cantidad: Decimal = Field(default=Decimal("0"), max_digits=12, decimal_places=6, sa_type=Numeric(12, 6))
    unidad_medida_id: int = Field(foreign_key="unidadmedida.id")
    habilitado: bool = Field(default=True)

    #Audit 
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc),sa_column_kwargs={"onupdate": lambda: datetime.now(timezone.utc)})

    #Relaciones
    unidad_medida: Optional["UnidadMedida"] = Relationship()
    
class IngredientesFiltros (BaseFiltros):
    nombre: str | None = None
    precio_menor: Decimal | None = None
    precio_mayor: Decimal | None = None
    stock: bool | None = None
    tipo_unidad: str | None = None
    alergenos: bool | None = None

