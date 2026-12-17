from fastapi import APIRouter, Depends, HTTPException, status

from app.modules.MovimientoStock.schema import MovimientoIngrediente, MovimientoProducto, MovimientoStockRead
from app.core.deps import get_uow
from app.core.UnitOfWork import UnitOfWork
from app.modules.MovimientoStock import service as movimientos_service


router = APIRouter(prefix="/inventario/stock", tags=["Inventario"])

@router.get("/", response_model=list[MovimientoStockRead], status_code=status.HTTP_200_OK)
def get_all(
    uow: UnitOfWork = Depends(get_uow)
):
    return uow.movimientos.get_all()

@router.post("/ingrediente/registrar", response_model=MovimientoStockRead, status_code=status.HTTP_201_CREATED)
def movimiento_ingrediente(
    data: MovimientoIngrediente,
    uow: UnitOfWork = Depends(get_uow)
):
    return movimientos_service.registrar_movimiento_ingrediente(uow, data)

@router.post("/producto/registrar", response_model=MovimientoStockRead, status_code=status.HTTP_201_CREATED)
def movimiento_producto(
    data: MovimientoProducto,
    uow: UnitOfWork = Depends(get_uow)
):
    return movimientos_service.registrar_movimiento_producto(uow, data)




