from decimal import Decimal
from typing import List, Optional

from fastapi import HTTPException, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy import ScalarResult
from sqlmodel import select

from app.modules.DetalleProducto.model import DetalleProducto
from app.modules.Producto.utils import calcular_stock, validar_datos
from app.modules.Ingrediente.model import Ingrediente
from app.modules.Cloudinary.model import Imagen
from app.core.UnitOfWork import UnitOfWork
from app.modules.Producto.model import Producto, ProductoFiltros
from app.modules.Producto.schema import ProductoCreate, ProductoDisponibilidadUpdate, ProductoIngredienteCreate, ProductoRead
from app.modules.ProductoCategoria.model import ProductoCategoria
from app.modules.ProductoIngrediente.model import ProductoIngrediente
from app.core.WsManager import ws_manager


def get_productos(uow: UnitOfWork, es_admin: bool, page: int) -> List[Producto]:
    offset = (page - 1) * 5
    return uow.productos.get_productos_filtrado(es_admin, offset, 5)

def get_filtrados(uow: UnitOfWork, filtros: ProductoFiltros):
    return uow.productos.get_filtrados(filtros)

def get_by_id(uow: UnitOfWork, producto_id: int) -> Producto:
    producto = uow.productos.get_habilitado(producto_id)
    if not producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return producto

def _normalizarCantidades(uow: UnitOfWork, lista: list[ProductoIngredienteCreate], ingredientes_dict: dict[int, Ingrediente]):
    unidades = uow.unidades_medida.get_all()
    unidades_dict = {u.id: u for u in unidades}

    for ingr in lista:
        if ingr.cantidad <= 0:
            raise HTTPException(
                status_code=400,
                detail="El ingrediente debe tener una cantidad mayor a 0"
            )

        unidad_producto_ingrediente = unidades_dict.get(ingr.unidad_medida_id)

        if not unidad_producto_ingrediente:
            raise HTTPException(
                status_code=404,
                detail="Unidad de medida no encontrada"
            )

        ingrediente = ingredientes_dict.get(ingr.ingrediente_id)

        if not ingrediente:
            raise HTTPException(
                status_code=404,
                detail="Ingrediente no encontrado"
            )

        if unidad_producto_ingrediente.tipo != ingrediente.unidad_medida.tipo:
            raise HTTPException(
                status_code=400,
                detail="La unidad de medida no corresponde al tipo de ingrediente"
            )

        if unidad_producto_ingrediente.simbolo in ("g", "ml"):
            ingr.cantidad /= 1000
        elif unidad_producto_ingrediente.simbolo == "u":
            ingr.cantidad /= 12

    return lista

def _calcular_stock(uow: UnitOfWork, data: ProductoCreate) -> int:
    if data.es_final:
        return 0

    if not data.producto_ingredientes:
        raise HTTPException(status_code=400, detail="Un producto debe tener al menos un ingrediente")

    ids = [item.ingrediente_id for item in data.producto_ingredientes]

    if len(ids) != len(set(ids)):
        raise HTTPException(
            status_code=400,
            detail="No se puede repetir un ingrediente en el producto"
        )

    ingredientes = uow.ingredientes.get_in_ids(ids)
    ingredientes_dict = {i.id: i for i in ingredientes}

    normalizados = [
        item.model_copy()
        for item in data.producto_ingredientes
    ]

    _normalizarCantidades(uow, normalizados, ingredientes_dict)

    disponibles = []

    for item in normalizados:
        ingrediente = ingredientes_dict[item.ingrediente_id]

        stock = ingrediente.stock_cantidad

        if ingrediente.unidad_medida.simbolo in ("g", "ml"):
            stock /= Decimal("1000")
        elif ingrediente.unidad_medida.simbolo == "u":
            stock /= Decimal("12")

        cantidad = Decimal(str(item.cantidad))
        disponibles.append(int(stock // cantidad))

    return min(disponibles)


async def create(uow: UnitOfWork, data: ProductoCreate):
    with uow:
        validar_datos(uow, data, None, None)

        producto = Producto(
            nombre=data.nombre,
            precio=data.precio,
            descripcion=data.descripcion,
            imagenes=[
                Imagen(url=img.url, public_id=img.public_id)
                for img in data.imagenes
            ],
            producto_ingrediente = (
                []
                if data.es_final
                else [
                    ProductoIngrediente(
                        cantidad=pi.cantidad,
                        es_removible=pi.es_removible,
                        ingrediente_id=pi.ingrediente_id,
                        unidad_medida_id=pi.unidad_medida_id,
                    )
                    for pi in data.producto_ingredientes
                ]
            ),
            producto_categoria=[
                ProductoCategoria(
                    categoria_id=pc.categoria_id,
                    es_principal=pc.es_principal,
                )
                for pc in data.producto_categorias
            ],
            habilitado=True,
            es_final=data.es_final
        )
        uow.productos.add(producto)

        stock = calcular_stock(producto)
        producto.stock_cantidad = stock

        resultado = ProductoRead.model_validate(producto)    

    await ws_manager.broadcast(resultado.model_dump(), "PRODUCTO_NUEVO")
    return resultado

async def update(uow: UnitOfWork, producto_id: int, data: ProductoCreate):
    with uow:
        validar_datos(uow, None, data, producto_id)
        producto = uow._session.get(Producto, producto_id, with_for_update=True)
        if not producto:
            raise HTTPException(status_code=404, detail="El producto a editar no fue encontrado.")

        producto.nombre = data.nombre
        producto.precio = data.precio
        producto.descripcion = data.descripcion
        producto.es_final = data.es_final
        producto.imagenes=[
            Imagen(url=img.url, public_id=img.public_id)
            for img in data.imagenes
        ]

        #-----------------------------------INGREDIENTES---------------------------------------#
        pi_cargados = uow.producto_ingredientes.get_by_producto(producto_id)
        pi_nuevos = {
            pi.ingrediente_id: pi
            for pi in pi_cargados
        }
        ingredientes_actualizados = []
        for ingr in data.producto_ingredientes:
            pi = pi_nuevos.pop(ingr.ingrediente_id, None)

            if pi:
                pi.cantidad = ingr.cantidad
                pi.unidad_medida_id = ingr.unidad_medida_id
                pi.es_removible = ingr.es_removible
                ingredientes_actualizados.append(pi)
            else:
                ingredientes_actualizados.append(
                    ProductoIngrediente(
                        producto_id=producto_id,
                        ingrediente_id=ingr.ingrediente_id,
                        cantidad=ingr.cantidad,
                        unidad_medida_id=ingr.unidad_medida_id,
                        es_removible=ingr.es_removible
                    )
                )
        for pi in pi_nuevos.values():
            uow.producto_ingredientes.delete(pi)
        producto.producto_ingrediente = ingredientes_actualizados
        producto.stock_cantidad = calcular_stock(producto)

        #-----------------------------------CATEGORIAS-----------------------------------------------#         
        pc_cargados = uow.producto_categorias.get_by_producto(producto_id)
        pc_nuevas = {
            pc.categoria_id: pc 
            for pc in pc_cargados
        }
        categorias_actualizadas = []
        for cat in data.producto_categorias:
            pc = pc_nuevas.pop(cat.categoria_id, None)
            if pc:
                pc.es_principal = cat.es_principal
                categorias_actualizadas.append(pc)
            else:
                categorias_actualizadas.append(
                    ProductoCategoria(
                        producto_id=producto_id,
                        ingrediente_id=cat.categoria_id,
                        es_principal=cat.es_principal
                    )
                )
        for pc in pc_nuevas.values():
            uow.producto_categorias.delete(pc)
        producto.producto_categoria = categorias_actualizadas
    

        resultado = ProductoRead.model_validate(producto)

        #-------------------------------------RETURN---------------------------------------------#

    await ws_manager.broadcast(resultado.model_dump(), "PRODUCTO_ACTUALIZADO")
    return resultado


async def update_disponibilidad(uow: UnitOfWork, producto_id: int, data: ProductoDisponibilidadUpdate) -> Producto:
    with uow:
        producto = uow.productos.get_habilitado(producto_id)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        producto.stock_cantidad = data.stock_cantidad
        producto.disponible = data.disponible
        resultado = ProductoRead.model_validate(producto)
        
    await ws_manager.broadcast(resultado.model_dump(), "PRODUCTO-ACTUALIZADO")
    return resultado


async def reactivar(uow: UnitOfWork, producto_id: int) -> Producto:
    with uow:
        producto = uow.productos.get_by_id(producto_id)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        producto.habilitado = not producto.habilitado
        resultado = ProductoRead.model_validate(producto)

    await ws_manager.broadcast(resultado.model_dump(), "PRODUCTO-ACTUALIZADO")
    return resultado


def update_imagen(uow: UnitOfWork, producto_id: int, imagen_url: str) -> Producto:
    with uow:
        producto = uow.productos.get_habilitado(producto_id)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")
        if imagen_url not in producto.imagenes_url:
            producto.imagenes_url = producto.imagenes_url + [imagen_url]
        return producto

def delete(uow: UnitOfWork, producto_id: int) -> None:
    with uow:
        producto = uow._session.get(Producto, producto_id)
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")

        detalles = uow._session.exec(
            select(DetalleProducto.id)
            .where(DetalleProducto.producto_id == producto_id)
            .limit(1)
        ).first()

        if detalles:
            raise HTTPException(
                status_code=400,
                detail="No se puede eliminar un producto que tiene pedidos asociados. Desactívelo."
            )

        uow.productos.delete(producto)

def modificar_estado(uow: UnitOfWork, producto_id: int):
    with uow:
        producto = uow.productos.get_by_id(producto_id)

        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado")

        producto.habilitado = not producto.habilitado
        return producto


