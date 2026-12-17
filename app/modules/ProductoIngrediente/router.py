from fastapi import APIRouter, Depends

from app.modules.ProductoIngrediente.schema import ProductoIngredienteRead
from app.core.deps import get_uow
from app.core.UnitOfWork import UnitOfWork

router = APIRouter(prefix="/producto_ingredientes", tags=["ProductoIngredientes"])

@router.get('/producto/{producto_id}', response_model=list[ProductoIngredienteRead])
def get_porProducto(
    producto_id: int,
    uow: UnitOfWork= Depends(get_uow)
):
    return uow.producto_ingredientes.get_by_producto(producto_id)

@router.get('/ingrediente/{ingrediente_id}', response_model=list[ProductoIngredienteRead])
def get_by_ingrediente(
    ingrediente_id: int,
    uow: UnitOfWork= Depends(get_uow)
):
    return uow.producto_ingredientes.get_by_ingrediente(ingrediente_id)