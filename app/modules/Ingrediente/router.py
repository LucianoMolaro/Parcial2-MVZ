from fastapi import APIRouter, Depends, status

from app.modules.Ingrediente.model import IngredientesFiltros
from app.core.deps import get_current_active_user, get_uow, require_role
from app.core.UnitOfWork import UnitOfWork
from app.modules.Ingrediente.schema import IngredienteCreate, IngredienteRead, IngredienteUpdate
from app.modules.Ingrediente import service as ingrediente_service

router = APIRouter(prefix="/ingredientes", tags=["Ingredientes"])

@router.get("/todos", response_model=list[IngredienteRead])
def obtener_ingredientes(
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(get_current_active_user),
):
    return ingrediente_service.get_all(uow)

@router.get("/registros/totales")
def get_cantidad_registros(
    uow: UnitOfWork = Depends(get_uow),
):
    return ingrediente_service.get_total_registros(uow)

@router.get("/filtrados", response_model=list[IngredienteRead])
def obtener_ingredientes(
    filtros: IngredientesFiltros = Depends(),
    uow: UnitOfWork = Depends(get_uow),
    # _=Depends(get_current_active_user),
):
    return ingrediente_service.get_filtrados(uow, filtros)


@router.get("/{ingrediente_id}", response_model=IngredienteRead)
def obtener_ingrediente(
    ingrediente_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return ingrediente_service.get_by_id(uow, ingrediente_id)


@router.post("/crear", response_model=IngredienteRead, status_code=status.HTTP_201_CREATED)
async def crear_ingrediente(
    data: IngredienteCreate,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN"])),
):
    return await ingrediente_service.create(uow, data)


@router.put("/editar/{ingrediente_id}", response_model=IngredienteRead)
async def editar_ingrediente(
    ingrediente_id: int,
    data: IngredienteCreate,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return await ingrediente_service.update(uow, data, ingrediente_id)


@router.put("/desactivar/{ingrediente_id}", response_model=IngredienteRead, status_code=status.HTTP_200_OK)
async def desactivar_ingrediente(
    ingrediente_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    return await ingrediente_service.desactivate(uow, ingrediente_id)


@router.delete("/eliminar/{ingrediente_id}", status_code=status.HTTP_200_OK)
def eliminar_ingrediente(
    ingrediente_id: int,
    uow: UnitOfWork = Depends(get_uow),
    _=Depends(require_role(["ADMIN", "STOCK"])),
):
    ingrediente_service.eliminar(uow, ingrediente_id)