from typing import Any, List, Optional
from fastapi import HTTPException
from sqlmodel import select

from app.core.UnitOfWork import UnitOfWork
from app.modules.Categoria.model import Categoria, CategoriaFiltros
from app.modules.Categoria.schema import CategoriaCreate, CategoriaRead
from app.modules.Cloudinary.model import Imagen
from app.modules.Usuario.model import Usuario
from app.core.WsManager import ws_manager


def get_principales_admin(uow: UnitOfWork):
    return uow.categoria.get_principales()

def get_total_registros(uow: UnitOfWork):
    return uow.categoria.get_total_registros()

def get_filtrados(uow:UnitOfWork, filtros: CategoriaFiltros):
    return uow.categoria.get_filtrados(filtros)

def get_principales_catalogo(uow: UnitOfWork):        
    return uow.categoria.get_principales(Categoria.habilitado==True, Categoria.parent == None)

def get_por_padre(uow: UnitOfWork, current_user: Usuario, pid: int):

    roles = [rol.codigo for rol in current_user.roles]
    match roles:
        case ["ADMIN"]:
            return uow.categoria.get_por_padre(Categoria.parent_id == pid)
        case _:
            return uow.categoria.get_por_padre(Categoria.habilitado==True, Categoria.parent_id == pid)        
    

def get_by_id(uow: UnitOfWork, categoria_id: int) -> Categoria:
    c = uow.categoria.get_habilitada(categoria_id)
    if not c:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    return c


def get_arbol(uow: UnitOfWork, categoria_id: int):
    return uow.categoria.get_arbol(categoria_id)


async def create(uow: UnitOfWork, data: CategoriaCreate):
    with uow:
        if data.parent_id and not uow.categoria.get_by_id(data.parent_id):
            raise HTTPException(status_code=404, detail="Categoría padre no encontrada")
        nueva = Categoria(
            nombre=data.nombre,
            descripcion=data.descripcion,
            parent_id=data.parent_id,
            cloudinary=Imagen(
                url=data.cloudinary.url,
                public_id=data.cloudinary.public_id
            ),
        )

        categoria = uow.categoria.add(nueva)
        resultado = CategoriaRead.model_validate(categoria)

    await ws_manager.broadcast(resultado.model_dump(), "CATEGORIA-NUEVA")
    return resultado


async def update(uow: UnitOfWork, data: CategoriaRead):
    with uow:
        c = uow.categoria.get_by_id(data.id)
        if not c:
            raise HTTPException(status_code=404, detail="Categoría no encontrada")
        c.nombre = data.nombre
        c.descripcion = data.descripcion
        c.parent_id = data.parent_id
        c.habilitado = data.habilitado
        c.cloudinary.url = data.cloudinary.url
        c.cloudinary.public_id = data.cloudinary.public_id


        resultado = CategoriaRead.model_validate(c)
    
    await ws_manager.broadcast(resultado.model_dump(), "CATEGORIA-EDITADA")
    return resultado


async def cambiar_estado(uow: UnitOfWork, categoria_id: int) -> CategoriaRead:
    with uow:
        c = uow.categoria.get_by_id(categoria_id)
        if not c:
            raise HTTPException(status_code=404, detail="Categoría no encontrada")
        
        c.habilitado = not c.habilitado

        resultado = CategoriaRead.model_validate(c)

    await ws_manager.broadcast(resultado.model_dump(), "CATEGORIA-ESTADO")
    return resultado


def delete(uow: UnitOfWork, categoria_id: int) -> None:
    with uow:
        c = uow.categoria.get_by_id(categoria_id)
        if not c:
            raise HTTPException(status_code=404, detail="Categoría no encontrada")
        
        if uow.producto_categorias.get_by_categoria(categoria_id):
            raise HTTPException(
                status_code=409,
                detail="No se puede eliminar una categoría con productos activos",
            )

        uow.categoria.delete(c)


def get_arbol_y_subcategorias (uow: UnitOfWork, id: int):
    categoria = uow.categoria.get_by_id(id)

    if not categoria:
        raise HTTPException(
            status_code=404,
            detail="No se encontró la categoria con el id solicitado"
        )

    arbol = get_arbol(uow, id)

    return {"arbol": arbol, "subcategorias": categoria.subcategorias}
