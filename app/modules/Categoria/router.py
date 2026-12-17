from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.modules.Categoria.model import CategoriaFiltros
from app.core.deps import get_current_active_user, get_current_user, get_uow, require_role
from app.core.UnitOfWork import UnitOfWork
from app.modules.Categoria.schema import CategoriaCreate, CategoriaRead
from app.modules.Categoria import service as categoria_service

router = APIRouter(prefix="/categorias", tags=["Categorias"])


@router.get("/admin", response_model=list[CategoriaRead])
def listar_principales(
    uow: UnitOfWork = Depends(get_uow),
    _ = require_role(["ADMIN"])
):
    return categoria_service.get_principales_admin(uow)

@router.get("/registros/totales")
def get_cantidad_registros(
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(['ADMIN']))
):
    return categoria_service.get_total_registros(uow)

@router.get("/filtradas", response_model=list[CategoriaRead])
def get_filtradas(
    filtros: CategoriaFiltros = Depends(),
    uow: UnitOfWork = Depends(get_uow)
):
    return categoria_service.get_filtrados(uow, filtros)

@router.get("/ays/{id}")
def get_arbol_y_subcategorias(
    id: int,
    uow: UnitOfWork = Depends(get_uow),
    _ = require_role(["ADMIN"])
):
    return categoria_service.get_arbol_y_subcategorias(uow, id)

@router.get("/catalogo", response_model=list[CategoriaRead])
def listar_principales(
    uow: UnitOfWork = Depends(get_uow)
):
    return categoria_service.get_principales_catalogo(uow)

@router.get("/subcategorias/{pid}", response_model=list[CategoriaRead])
def listar_subcategorias(
    pid: int,
    uow: UnitOfWork = Depends(get_uow),
    current_user = Depends(get_current_user)
):
    return categoria_service.get_por_padre(uow, current_user, pid)


@router.get("/{categoria_id}", response_model=CategoriaCreate)
def obtener_categoria(
    categoria_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(get_current_active_user),
):
    return categoria_service.get_by_id(uow, categoria_id)

@router.get("/niveles/{categoria_id}")
def cargar_arbol(
    categoria_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN"])),
):
    return categoria_service.get_arbol(uow, categoria_id)



@router.post("/crear", response_model=CategoriaRead, status_code=201)
async def crear_categoria(
    datos: CategoriaCreate,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN"])),
):
    return await categoria_service.create(uow, datos)


@router.put("/editar/{categoria_id}", response_model=CategoriaRead, status_code=status.HTTP_200_OK)
async def editar_categoria(
    datos: CategoriaRead,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN"])),
):
    return await categoria_service.update(uow, datos)


@router.patch("/cambiar-estado/{categoria_id}", response_model=CategoriaRead, status_code=200)
async def desactivar_categoria(
    categoria_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN"])),
):
    return await categoria_service.cambiar_estado(uow, categoria_id)

@router.delete("/eliminar/{categoria_id}", status_code=204)
def eliminar_categoria(
    categoria_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN"])),
):
    categoria_service.delete(uow, categoria_id)