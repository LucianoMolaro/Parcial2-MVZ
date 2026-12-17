from fastapi import HTTPException, status  

from app.modules.Producto.utils import actualizarStockProductos
from app.modules.ProductoIngrediente.model import ProductoIngrediente
from app.modules.DetalleProducto.schema import DetalleProductoCreate
from app.modules.Ingrediente.schema import IngredienteConsumo
from app.modules.Producto.model import Producto
from app.modules.MovimientoStock.model import MovimientoStock
from app.modules.Ingrediente import utils as utils_ingrediente
from app.modules.UnidadMedida.model import UnidadMedida
from app.modules.Ingrediente.model import Ingrediente
from app.core.UnitOfWork import UnitOfWork
from app.modules.MovimientoStock.schema import MovimientoIngrediente, MovimientoProducto, MovimientoStockRead, TipoMovimiento
from sqlalchemy.orm import selectinload


def registrar_movimiento_ingrediente(uow: UnitOfWork, data: MovimientoIngrediente) -> MovimientoStockRead:
    with uow:
        ingrediente = uow._session.get(
            Ingrediente,
            data.ingrediente_id,
            options=[selectinload(Ingrediente.unidad_medida)],
            with_for_update=True,
        )
        if not ingrediente:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No se encontró el ingrediente",
            )

        unidad_medida = uow._session.get(UnidadMedida, data.unidad_medida_id)
        if not unidad_medida:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No se encontró la unidad de medida cargada",
            )

        try:
            cantidad_normalizada = utils_ingrediente.convertir_a_unidad_ingrediente(
                data.cantidad, unidad_medida, ingrediente
            )
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=str(e),
            )

        stock_anterior = ingrediente.stock_cantidad

        if data.tipo == TipoMovimiento.EGRESO:
            if stock_anterior < cantidad_normalizada:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Stock insuficiente para realizar el egreso",
                )
            ingrediente.stock_cantidad -= cantidad_normalizada
            cantidad_movimiento = cantidad_normalizada

        elif data.tipo == TipoMovimiento.INGRESO:
            ingrediente.stock_cantidad += cantidad_normalizada
            cantidad_movimiento = cantidad_normalizada

        elif data.tipo == TipoMovimiento.AJUSTE:
            diferencia = cantidad_normalizada - stock_anterior
            if diferencia == 0:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="El stock contado es igual al stock actual, no hay diferencia para ajustar",
                )
            ingrediente.stock_cantidad = cantidad_normalizada
            cantidad_movimiento = abs(diferencia)

        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Tipo de movimiento no soportado: {data.tipo}",
            )

        productos_ingredientes = uow.producto_ingredientes.get_by_ingrediente(ingrediente.id)
        productos_ids = { pi.producto_id for pi in productos_ingredientes}
        productos_actualizar = uow.productos.get_by_ids(productos_ids)
        actualizarStockProductos(productos_actualizar)

        movimiento_generado = MovimientoStock(
            ingrediente_id=ingrediente.id,
            stock_anterior=stock_anterior,
            stock_nuevo=ingrediente.stock_cantidad,
            cantidad=cantidad_movimiento,
            unidad_medida_id=ingrediente.unidad_medida.id,
            tipo=data.tipo,
        )

        movimiento = uow.movimientos.add(movimiento_generado)
        resultado = MovimientoStockRead.model_validate(movimiento)

    return resultado

def registrar_movimiento_producto(uow: UnitOfWork, data: MovimientoProducto) -> MovimientoStockRead:
    with uow:
        producto = uow._session.get(
            Producto,
            data.producto_id,
            with_for_update=True,

        )

        if not producto:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No se encontró el producto enviado para modificar"
            )

        if len(producto.producto_ingrediente) > 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No se puede modificar el stock de un producto con ingredientes"
            )

        stock_anterior = producto.stock_cantidad
        cantidad_movimiento = data.cantidad

        if data.tipo == TipoMovimiento.INGRESO:
            producto.stock_cantidad  += data.cantidad

        elif data.tipo == TipoMovimiento.EGRESO:
            if producto.stock_cantidad < data.cantidad:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"No hay suficiente stock de {producto.nombre} ({producto.stock_cantidad}u) para quitar {data.cantidad}u"
                ) 

            producto.stock_cantidad -= data.cantidad

        elif data.tipo == TipoMovimiento.AJUSTE:
            diferencia = data.cantidad - producto.stock_cantidad
            if diferencia == 0:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="El stock contado es igual al stock actual, no hay diferencia para ajustar",
                )
            producto.stock_cantidad = data.cantidad
            cantidad_movimiento = abs(diferencia)

        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Tipo de movimiento no soportado: {data.tipo}",
            )

        movimiento_generado = MovimientoStock(
            producto_id=producto.id,
            stock_anterior=stock_anterior,
            stock_nuevo=producto.stock_cantidad,
            cantidad=cantidad_movimiento,
            unidad_medida_id=3,
            tipo=data.tipo,
        )

        movimiento = uow.movimientos.add(movimiento_generado)
        resultado = MovimientoStockRead.model_validate(movimiento)
    
    return resultado

def registrar_movimiento_pedido(
    uow: UnitOfWork,
    consumos_ingredientes: list[IngredienteConsumo],
    consumo_productos: list[DetalleProductoCreate],
    pedido_id: int
):
    movimientos: list[MovimientoStock] = []
    actualizaciones = []

    for ci in consumos_ingredientes:
        ingr = uow._session.get(Ingrediente, ci.ingrediente_id)

        stock_anterior = ingr.stock_cantidad
        stock_nuevo = stock_anterior - ci.cantidad

        if stock_nuevo < 0:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para el ingrediente {ingr.nombre}"
            )

        actualizaciones.append((ingr, stock_nuevo))

        movimientos.append(
            MovimientoStock(
                unidad_medida_id=ci.unidad_medida_id,
                cantidad=ci.cantidad,
                tipo=TipoMovimiento.EGRESO,
                ingrediente_id=ci.ingrediente_id,
                pedido_id=pedido_id,
                stock_anterior=stock_anterior,
                stock_nuevo=stock_nuevo
            )
        )

    for cp in consumo_productos:
        producto = uow._session.get(Producto, cp.producto_id)

        stock_anterior = producto.stock_cantidad
        stock_nuevo = stock_anterior - cp.cantidad

        if stock_nuevo < 0:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente para el producto {producto.nombre}"
            )

        actualizaciones.append((producto, stock_nuevo))

        movimientos.append(
            MovimientoStock(
                unidad_medida_id=3,
                cantidad=cp.cantidad,
                tipo=TipoMovimiento.EGRESO,
                producto_id=cp.producto_id,
                pedido_id=pedido_id,
                stock_anterior=stock_anterior,
                stock_nuevo=stock_nuevo
            )
        )

    # Aplicar actualizaciones y registrar movimientos
    for objeto, stock_nuevo in actualizaciones:
        objeto.stock_cantidad = stock_nuevo

    uow._session.add_all(movimientos)

def registrar_devolucion_pedido(uow: UnitOfWork, data: list[MovimientoStock]):
    print("ENTRÓ A REGISTRAR DEVOLUCIÓN")
    print("DATA:", data)
    ingredientes_ids = [
        m.ingrediente_id for m in data
        if m.ingrediente_id is not None
    ]

    productos_ids = [
        m.producto_id for m in data
        if m.producto_id is not None
    ]

    ingredientes = uow.ingredientes.get_in_ids(ingredientes_ids)
    productos = uow.productos.get_by_ids(productos_ids)

    ingredientes_por_id = {i.id: i for i in ingredientes}
    productos_por_id = {p.id: p for p in productos}

    for m in data:
        print("MOVIMIENTO:", m.id, m.ingrediente_id, m.producto_id, m.cantidad)
        if m.ingrediente_id is not None:
            ingrediente = ingredientes_por_id[m.ingrediente_id]

            stock_anterior = ingrediente.stock_cantidad

            ingrediente.stock_cantidad += m.cantidad

            movimiento = uow._session.add(
                MovimientoStock(
                    pedido_id=m.pedido_id,
                    ingrediente_id=m.ingrediente_id,
                    stock_anterior=stock_anterior,
                    stock_nuevo=ingrediente.stock_cantidad,
                    cantidad=m.cantidad,
                    tipo=TipoMovimiento.DEVOLUCION,
                    unidad_medida_id=m.unidad_medida_id
                )
            )
        

            productos_ingredientes = uow.producto_ingredientes.get_by_ingrediente(ingrediente.id)
            productos_ids = { pi.producto_id for pi in productos_ingredientes}
            productos_actualizar = uow.productos.get_by_ids(productos_ids)
            actualizarStockProductos(productos_actualizar)

        else:
            producto = productos_por_id[m.producto_id]

            stock_anterior = producto.stock_cantidad

            producto.stock_cantidad += m.cantidad

            uow._session.add(
                MovimientoStock(
                    pedido_id=m.pedido_id,
                    producto_id=m.producto_id,
                    stock_anterior=stock_anterior,
                    stock_nuevo=producto.stock_cantidad,
                    cantidad=m.cantidad,
                    tipo=TipoMovimiento.DEVOLUCION,
                    unidad_medida_id=m.unidad_medida_id
                )
            )

            

    

