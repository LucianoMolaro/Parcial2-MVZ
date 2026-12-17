from sqlmodel import Field,  SQLModel

class FormaPago(SQLModel, table=True):
    codigo: str = Field(default=None, primary_key=True, max_length=20)
    descripcion: str = Field(default=None, max_length=80)
    habilitado: bool = Field(default=True)
