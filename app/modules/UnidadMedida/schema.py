from datetime import datetime
from sqlmodel import SQLModel


class UnidadMedidaRead(SQLModel):
    id: int 
    nombre: str 
    simbolo: str
    tipo: str 

class UnidadMedidaReduce(SQLModel):
    id: int
    simbolo: str

