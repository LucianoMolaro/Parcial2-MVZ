from decimal import Decimal
from typing import List, Optional
from fastapi import HTTPException, status
from app.modules.Producto.utils import actualizarStockProductos
from app.modules.MovimientoStock.schema import TipoMovimiento
from app.modules.MovimientoStock.model import MovimientoStock
from app.modules.Usuario.model import Usuario
from app.modules.Pedido.utils import calcularConsumoPedido, normalizar_consumos, simplificarDetalles
from app.modules.Producto.model import Producto
from app.modules.FormaPago.model import FormaPago
from app.modules.DireccionEntrega.model import DireccionEntrega
from app.core.MercadoPago import crear_preferencia
from app.core.UnitOfWork import UnitOfWork
from app.core.WsManager import ws_manager
from app.core.Config import settings
from app.modules.DetalleProducto.model import DetalleProducto
from app.modules.DetalleProducto import service as detalle_producto_service
from app.modules.MovimientoStock import service as movimientos_service 
from app.modules.HistorialEstadoPedido.model import HistorialEstadoPedido
from app.modules.Pedido.model import Pedido, PedidosFiltros
from app.modules.Pedido.schema import PedidoCambiarEstado, PedidoCreate, PedidoRead


def get_all(uow: UnitOfWork) -> List[Pedido]:
    return uow.pedidos.get_all_filtrado(None, 0, None)


def get_by_id(uow: UnitOfWork, pedido_id: int) -> Pedido:
    pedido = uow.pedidos.get_by_id(pedido_id)
    if not pedido:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return pedido

DESCUENTOS = {
    "BIENVENIDO10": 10,
    "PEDIDO15": 15,
    "PROMO20": 20
}

async def crear_pedido(uow: UnitOfWork, data: PedidoCreate, usuario_id: int) -> tuple[Pedido, Optional[str]]:
    
    if data.direccion_entrega_id:
        direccion = uow._session.get(DireccionEntrega, data.direccion_entrega_id)

        if not direccion:
            raise HTTPException(status_code=404, detail="La direccion ingresada no es válida.")

    forma_pago = uow._session.get(FormaPago, data.forma_pago_codigo)
    if not forma_pago:
        raise HTTPException(status_code=404, detail="La forma de pago ingresada no es válida.")

    with uow:
        consumos_ingredientes = calcularConsumoPedido(uow, data.detalles_producto)

        ingrediente_ids = {consumo.ingrediente_id for consumo in consumos_ingredientes}

        ingredientes_utilizados = uow.ingredientes.get_in_ids(ingrediente_ids)
        unidades_medida = uow.unidades_medida.get_all()

        consumos_normalizados = normalizar_consumos(ingredientes_utilizados, unidades_medida, consumos_ingredientes)

        simplificados = simplificarDetalles(data.detalles_producto)
        productos_ids = {prod.producto_id for prod in simplificados}

        productos = uow.productos.get_by_ids(productos_ids)

        productos_finales_ids = {
            producto.id for producto in productos
            if producto.es_final
        }

        productos_actualizar_ids = {
            producto.id for producto in productos
            if not producto.es_final
        }

        productos_actualizar = uow.productos.get_by_ids(productos_actualizar_ids)

        detalle_productos_finales = [
            detalle for detalle in simplificados
            if detalle.producto_id in productos_finales_ids
        ]

        
        detalle_producto_service.validar_stock_disponible(uow, detalle_productos_finales)

        productos_dict = {producto.id: producto for producto in productos}

        subtotal = sum(
            productos_dict[detalle.producto_id].precio * detalle.cantidad
            for detalle in simplificados
        )

        porcentaje = DESCUENTOS.get(
            data.codigo_descuento.strip().upper()
        ) if data.codigo_descuento else Decimal("0")

        descuento = subtotal * porcentaje / Decimal("100")

        costo_envio = Decimal("1500")

        total = subtotal - descuento + costo_envio

        pedido = Pedido(
            usuario_id=usuario_id,
            direccion_entrega_id=data.direccion_entrega_id,
            forma_pago_codigo=data.forma_pago_codigo,
            estado_codigo="PENDIENTE",
            subtotal=subtotal,
            descuento=descuento,
            costo_envio=costo_envio,
            total=total,
        )
        uow.pedidos.add(pedido)

        movimientos_service.registrar_movimiento_pedido(uow, consumos_normalizados, detalle_productos_finales, pedido.id)

        detalles_nuevos: list[DetalleProducto] = []
        for item in data.detalles_producto:
            nuevo = detalle_producto_service.crear_detalle(uow, item, pedido.id)
            detalles_nuevos.append(nuevo)
        
        pedido.detalles_producto.extend(detalles_nuevos)

        actualizarStockProductos(productos_actualizar)

    await ws_manager.broadcast(
        {
            "pedido_id": pedido.id,
            "usuario_id": pedido.usuario_id,
            "estado_codigo": pedido.estado_codigo,
            "total": float(pedido.total),
        },
        "PEDIDO_NUEVO",
    )

    init_point = None
    if forma_pago.codigo == "MERCADOPAGO":
        preference_data = {
            "items": [{"title": f"Pedido #{pedido.id}", "quantity": 1, "unit_price": float(pedido.total)}],
            "back_urls": {
                # TODO: reemplazar por la URL real del front en cada ambiente
                "success": "https://x9vxvqtm-5173.brs.devtunnels.ms/",
                "failure": "https://x9vxvqtm-5173.brs.devtunnels.ms/",
                "pending": "https://x9vxvqtm-5173.brs.devtunnels.ms/",
            },
            "auto_return": "approved",
            "external_reference": str(pedido.id),
            "notification_url": f"{settings.MP_URL}/pagos/crear",
        }
        resultado = crear_preferencia(preference_data)
        init_point = resultado.get("init_point")

    return pedido, init_point


async def avanzar_estado(uow: UnitOfWork, pedido_id: int) -> PedidoRead:
    with uow:
        pedido = uow._session.get(Pedido, pedido_id, with_for_update=True)
        if not pedido:
            raise HTTPException(status_code=404, detail="Pedido no encontrado")

        if pedido.estado_pedido.es_terminal:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El pedido ya fue entregado al cliente o cancelado.")

        estado_anterior = pedido.estado_codigo

        nuevo_estado_orden = pedido.estado_pedido.orden
        estado_nuevo = uow.estados_pedido.get_by_orden(nuevo_estado_orden + 1)

        if not estado_nuevo:
            raise HTTPException(
                status_code=400,
                detail="El pedido ya alcanzó el último estado."
            )

        estado_hacia = estado_nuevo.codigo

        if estado_hacia == "CONFIRMADO" and pedido.forma_pago_codigo == "MERCADOPAGO":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debe esperar la confirmación del pago para continuar"
            )
        
        if estado_anterior == "EN_PREP":
            if pedido.direccion_entrega_id:
                estado_hacia = "EN_CAMINO"
            else:
                estado_hacia = "LISTO"

        pedido.estado_codigo = estado_hacia

        historial_nuevo = HistorialEstadoPedido(
            pedido_id=pedido.id,
            estado_desde_id=estado_anterior,
            estado_hacia_id=estado_hacia,
            usuario_id=pedido.usuario_id
        )

        pedido.historial.append(historial_nuevo)

        resultado = PedidoRead.model_validate(pedido)

    await ws_manager.broadcast(
        resultado.model_dump(),
        "PEDIDO-ESTADO-ACTUALIZADO"
    )

    return resultado

async def cancelar_pedido(uow: UnitOfWork, pedido_id: int, current_user: Usuario):
    with uow:
        pedido = uow._session.get(Pedido, pedido_id, with_for_update=True)
        if not pedido:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No sé encontró el pedido que quiso cancelar")

        if pedido.estado_pedido.es_terminal:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No es posible cancelar un pedido ya completado o cancelado")

        if current_user.rol_id == "CLIENTE":
            if pedido.estado_codigo not in ["PENDIENTE", "CONFIRMADO"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"No puedes cancelar el pedido mientras está {pedido.estado_pedido.descripcion}"
                )

        if pedido.estado_codigo in ["PENDIENTE", "CONFIRMADO"]:

            movimientos = uow.movimientos.get_by_pedido(pedido.id)
            egresos = [m for m in movimientos if m.tipo == TipoMovimiento.EGRESO]
            movimientos_service.registrar_devolucion_pedido(uow, egresos)

            
        historial_nuevo = HistorialEstadoPedido(
            pedido_id=pedido.id,
            usuario_id=pedido.usuario_id,
            estado_desde_id=pedido.estado_codigo,
            estado_hacia_id="CANCELADO"    
        )

        pedido.estado_codigo = "CANCELADO"
        pedido.historial.append(historial_nuevo)
        
        resultado = PedidoRead.model_validate(pedido)

    await ws_manager.broadcast(
        resultado.model_dump(),
        "PEDIDO-ESTADO-ACTUALIZADO"
    )

    return resultado


def get_filtrados(uow:UnitOfWork, filtros: PedidosFiltros):
    return uow.pedidos.get_filtrados(filtros)