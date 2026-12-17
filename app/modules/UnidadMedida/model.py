from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional
from sqlmodel import BigInteger, Field, SQLModel, Numeric

from app.modules.Filtros.model import BaseFiltros


class UnidadMedida(SQLModel, table=True):
    id: Optional[int] = Field(default=None,primary_key=True, sa_type=BigInteger)
    nombre: str = Field(max_length=50, unique=True)
    simbolo: str = Field(max_length=10, unique=True)
    tipo: str = Field(max_length=20)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    factor_conversion: Decimal = Field(default=Decimal("1"), sa_type=Numeric(12, 6))


class UnidadMedidaFiltros(BaseFiltros):
    tipo: Optional[str] = None 