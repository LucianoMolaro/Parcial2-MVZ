from sqlmodel import SQLModel


class EstadoPedidoRead(SQLModel):
    codigo: str 
    orden: int
    es_terminal: bool