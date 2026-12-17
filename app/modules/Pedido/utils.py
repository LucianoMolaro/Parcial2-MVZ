from app.modules.Ingrediente.utils import convertir_a_unidad_ingrediente
from app.modules.UnidadMedida.model import UnidadMedida
from app.modules.Ingrediente.model import Ingrediente
from app.modules.Ingrediente.schema import IngredienteConsumo
from app.core.UnitOfWork import UnitOfWork
from app.modules.DetalleProducto.schema import DetalleProductoCreate



def calcularConsumoPedido(
    uow: UnitOfWork,
    lista: list[DetalleProductoCreate]
):
    simplificada = simplificarDetalles(lista)

    producto_ids = {
        detalle.producto_id
        for detalle in simplificada
    }

    producto_ingredientes = (
        uow.producto_ingredientes.get_in_productos_ids(producto_ids)
        if producto_ids else []
    )

    consumos_ingredientes: list[IngredienteConsumo] = []

    for detalle in simplificada:
        for pi in producto_ingredientes:

            if pi.producto_id != detalle.producto_id:
                continue

            if pi.ingrediente_id in detalle.removidos_ids:
                continue

            consumos_ingredientes.append(
                IngredienteConsumo(
                    ingrediente_id=pi.ingrediente_id,
                    cantidad=detalle.cantidad * pi.cantidad,
                    unidad_medida_id=pi.unidad_medida_id
                )
            )

    return consumos_ingredientes


def simplificarDetalles(lista: list[DetalleProductoCreate]) -> list[DetalleProductoCreate]:

    lista_simplificada: list[DetalleProductoCreate] = []

    for detalle in lista:
        existe = next(
            (
                item for item in lista_simplificada
                if item.producto_id == detalle.producto_id
                and len(item.removidos_ids) == len(detalle.removidos_ids)
                and all(
                    id in detalle.removidos_ids
                    for id in item.removidos_ids
                )
            ),
            None
        )

        if existe:
            existe.cantidad += detalle.cantidad
            existe.precio += detalle.precio
        else:
            lista_simplificada.append(detalle)

    return lista_simplificada

def normalizar_consumos(
    lista_ingredientes: list[Ingrediente],
    lista_unidades: list[UnidadMedida],
    lista_consumo: list[IngredienteConsumo]
) -> list[IngredienteConsumo]:

    consumos_normalizados: list[IngredienteConsumo] = []

    for consumo in lista_consumo:
        ingrediente = next(
            i for i in lista_ingredientes
            if i.id == consumo.ingrediente_id
        )

        unidad_origen = next(
            u for u in lista_unidades
            if u.id == consumo.unidad_medida_id
        )

        cantidad = convertir_a_unidad_ingrediente(
            consumo.cantidad,
            unidad_origen,
            ingrediente
        )

        existe = next(
            (
                c for c in consumos_normalizados
                if c.ingrediente_id == consumo.ingrediente_id
            ),
            None
        )

        if existe:
            existe.cantidad += cantidad
        else:
            consumos_normalizados.append(
                IngredienteConsumo(
                    ingrediente_id=consumo.ingrediente_id,
                    cantidad=cantidad,
                    unidad_medida_id=ingrediente.unidad_medida_id
                )
            )

    return consumos_normalizados