from typing import Optional
from fastapi import WebSocket
from sqlmodel import SQLModel
from app.modules.Rol.schema import RolRead
from app.modules.DireccionEntrega.schema import DireccionRead

class UsuarioLogin(SQLModel):
    username: str
    password: str

class UsuarioRead(SQLModel):
    id: int
    nombre: str
    apellido: str
    email: str
    celular: Optional[str] = None
    username: str
    habilitado: bool
    direcciones: list[DireccionRead]
    rol: RolRead

class UsuarioReadReduce(SQLModel):
    id: int
    nombre: str
    apellido: str

class UsuarioCreate(SQLModel):
    nombre: str
    apellido: str
    email: str
    celular: str | None = None
    username: str
    password: str

class UsuarioUpdate(SQLModel):
    nombre: Optional[str] = None
    apellido: Optional[str] = None
    email: Optional[str] = None
    celular: Optional[str] = None
