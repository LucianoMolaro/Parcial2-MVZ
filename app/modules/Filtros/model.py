from enum import Enum

from pydantic import BaseModel, Field

class TipoOrden(str, Enum):
    antiguos = "ASC"
    recientes = "DESC"

class BaseFiltros (BaseModel):
    pagina: int | None = Field(default=None, ge=1, description="Número de página")
    busqueda: str | None = Field(default=None, description="Búsqueda por texto")
    habilitado: bool = Field(default=False)
    ordenFecha: TipoOrden | None = Field(default=None)




