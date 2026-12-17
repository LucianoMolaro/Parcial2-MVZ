from decimal import Decimal
from fastapi import HTTPException, status

from app.modules.Producto.model import Producto
from app.core.UnitOfWork import UnitOfWork
from app.modules.DetalleProducto.model import DetalleProducto
from app.modules.DetalleProducto.schema import DetalleProductoCreate
from app.modules.Pedido.schema import PedidoRead

def crear_detalle(uow: UnitOfWork, detalle: DetalleProductoCreate, pedido_id: int) -> DetalleProducto:

    if not detalle:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Debe enviar al menos un producto en el pedido.")

    removidos = uow.ingredientes.get_in_ids(detalle.removidos_ids)
    producto = uow._session.get(Producto, detalle.producto_id)

    if not producto:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No se encontro el producto: {producto.nombre}.")

    detalle_nuevo = DetalleProducto(
        pedido_id=pedido_id,
        producto_id=detalle.producto_id,
        removidos=removidos,
        cantidad=detalle.cantidad,
        precio=(producto.precio * detalle.cantidad)
    )

    return detalle_nuevo

def validar_stock_disponible(uow: UnitOfWork, detallesProducto: list[DetalleProductoCreate]) -> None:
    
    cantidades_por_producto: dict[int, int] = {}

    for item in detallesProducto:
        cantidades_por_producto[item.producto_id] = (cantidades_por_producto.get(item.producto_id, 0) + item.cantidad)

    for producto_id, cantidad_total in cantidades_por_producto.items():
        producto = uow._session.get(Producto, producto_id, with_for_update=True)
        
        if not producto:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No se encontró el producto con ID: {producto_id}"
            )
            
        if cantidad_total > producto.stock_cantidad:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"El producto '{producto.nombre}' no tiene suficiente stock (solicitado: {cantidad_total}, disponible: {producto.stock_cantidad})."
            )


def obtener_por_pedido(uow: UnitOfWork, pedido_id: int) -> list[PedidoRead]:
    pedido = uow.pedidos.get_by_id(pedido_id)
    if not pedido:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return pedido