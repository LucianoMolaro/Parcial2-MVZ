from typing import TYPE_CHECKING, Optional
from sqlmodel import Field, Relationship, SQLModel
from app.modules.UsuarioRol.model import UsuarioRol
if TYPE_CHECKING:
    from app.modules.DireccionEntrega.model import DireccionEntrega

    from app.modules.Pedido.model import Pedido
    from app.modules.Rol.model import Rol



class Usuario(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

    nombre: str = Field(max_length=80)
    apellido: str = Field(max_length=80)
    email: str = Field(unique=True, max_length=254)
    celular: Optional[str] = Field(default=None, max_length=20)
    username: str = Field(unique=True)
    password_hash: str = Field(max_length=60)
    habilitado: bool = Field(default=True)
    rol_id: str = Field(foreign_key="rol.codigo")

    rol: "Rol" = Relationship()
    direcciones: list["DireccionEntrega"] = Relationship(sa_relationship_kwargs={"cascade": "all, delete-orphan"})
    pedidos: list["Pedido"] = Relationship()