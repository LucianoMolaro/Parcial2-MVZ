from decimal import Decimal

from fastapi import HTTPException, status

from app.modules.Producto.schema import ProductoCreate
from app.modules.Ingrediente.utils import convertir_a_unidad_ingrediente
from app.modules.ProductoIngrediente.model import ProductoIngrediente
from app.core.UnitOfWork import UnitOfWork
from app.modules.Producto.model import Producto


def actualizarStockProductos(lista: list[Producto]):
    for p in lista:
        p.stock_cantidad = calcular_stock(p)


def validar_datos(
    uow: UnitOfWork,
    producto_create: ProductoCreate | None,
    producto_editar: ProductoCreate | None,
    id_editar: int | None
):
    producto = producto_create if producto_create else producto_editar

    if not producto:
        raise HTTPException(status_code=400, detail="No se recibieron datos del producto")

    nombre = producto.nombre.strip()

    if not nombre:
        raise HTTPException(status_code=400, detail="El nombre del producto es obligatorio")

    if uow.productos.nombre_existente(
        nombre,
        id_editar if producto_editar else None
    ):
        raise HTTPException(status_code=409, detail="Ya existe un producto con ese nombre")

    producto.nombre = nombre

    if producto.precio < 0:
        raise HTTPException(status_code=400, detail="El precio no puede ser negativo ni 0")

    if not producto.es_final:
        lista_ids = [
            pi.ingrediente_id
            for pi in producto.producto_ingredientes
        ]

        if len(lista_ids) <= 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El producto debe tener al menos 1 ingrediente.")

        if len(lista_ids) != len(set(lista_ids)):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No se permiten ingredientes duplicados")


def calcular_stock(producto: Producto) -> int:
    disponibles: list[int] = []

    for pi in producto.producto_ingrediente:
        cantidad_normalizada = Decimal(
            str(
                convertir_a_unidad_ingrediente(
                    Decimal(str(pi.cantidad)), pi.unidad_medida, pi.ingrediente
                )
            )
        )
        stock_actual = Decimal(str(pi.ingrediente.stock_cantidad))

        disponibles.append(int(stock_actual // cantidad_normalizada))

    if not disponibles:
        return 0
    
    return min(disponibles)


# def calcular_stock(producto: Producto) -> int:
#     producto_ingredientes = producto.producto_ingrediente
#     ingredientes_ids = { pi.ingrediente_id for pi in producto_ingredientes}
#     unificados: list[ProductoIngrediente] = []

#     for pi in producto_ingredientes:
#         existe = next(
#             (
#                 item for item in unificados
#                 if item.ingrediente_id == pi.ingrediente_id
#                 and item.unidad_medida_id == pi.unidad_medida_id
#                 and item.es_removible == pi.es_removible
#             ),
#             None
#         )

#         if existe:
#             existe.cantidad += pi.cantidad
#         else:
#             unificados.append(pi)

#     cantidades_normalizadas: list[ProductoIngrediente] = []

#     for pi in unificados:
#         cantidad = convertir_a_unidad_ingrediente(pi.cantidad, pi.unidad_medida, pi.ingrediente)
#         pi.cantidad = cantidad
#         cantidades_normalizadas.append(pi)

#     disponibles = []

#     for pi in cantidades_normalizadas:
#         cantidad = Decimal(str(pi.cantidad))
#         disponibles.append(int(pi.ingrediente.stock_cantidad // cantidad))

    
#     return min(disponibles)