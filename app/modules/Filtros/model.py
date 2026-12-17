from enum import Enum

from pydantic import BaseModel, Field

class BaseFiltros (BaseModel):
    pagina: int | None = Field(default=None, ge=1, description="Número de página")
    busqueda: str | None = Field(default=None, description="Búsqueda por texto")
    habilitado: bool = Field(default=False)
    ordenFecha: str | None = Field(default=None)

class TipoOrden(str, Enum):
    antiguos = "ASC"
    recientes = "DESC"


