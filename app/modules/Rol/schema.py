from typing import Optional
from sqlmodel import SQLModel

class RolRead(SQLModel):
    codigo: str
    nombre: str
    descripcion: Optional[str] = None