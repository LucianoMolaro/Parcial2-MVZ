from decimal import Decimal
from typing import List, Optional
from fastapi import HTTPException, status

from app.core.UnitOfWork import UnitOfWork
from app.modules.Cloudinary.service import upload_image
from app.modules.Ingrediente.model import Ingrediente, IngredientesFiltros
from app.modules.Ingrediente.schema import IngredienteCreate, IngredienteRead
from app.modules.UnidadMedida.schema import UnidadMedidaRead
from app.core.WsManager import ws_manager

def get_all(uow: UnitOfWork):
    return uow.ingredientes.get_all()

def get_total_registros(uow: UnitOfWork):
    return uow.ingredientes.get_total_registros()

def get_filtrados(uow: UnitOfWork, filtros: IngredientesFiltros):
    return uow.ingredientes.get_filtrados(filtros)

def get_by_id(uow: UnitOfWork, ingrediente_id: int) -> IngredienteRead:
    ing = uow.ingredientes.get_by_id(ingrediente_id)
    if not ing:
        raise HTTPException(status_code=404, detail="Ingrediente no encontrado")
    return ing


async def update(uow: UnitOfWork, data: IngredienteCreate, id: int) -> IngredienteRead:
    with uow:
        ing = uow.ingredientes.get_by_id(id)
        if not ing:
            raise HTTPException(status_code=404, detail="Ingrediente no encontrado")

        unidad = uow.unidades_medida.get_by_id(data.unidad_medida_id)
        if not unidad:
            raise HTTPException(status_code=404, detail="Unidad de medida no encontrada")

        if ing.unidad_medida_id != data.unidad_medida_id:
            ing.stock_cantidad = Decimal("0")

        ing.nombre = data.nombre
        ing.precio = data.precio
        ing.es_alergeno = data.es_alergeno
        ing.unidad_medida_id = data.unidad_medida_id

        resultado = IngredienteRead.model_validate(ing) 

    await ws_manager.broadcast(resultado, "INGREDIENTE-EDITADO")
    return resultado


async def create(uow: UnitOfWork, data: IngredienteCreate) -> IngredienteRead:
    data.nombre = data.nombre.strip()

    if not data.nombre:
        raise HTTPException(status_code=400, detail="El nombre es obligatorio")

    if data.unidad_medida_id is None:
        raise HTTPException(status_code=400, detail="Debe seleccionar una unidad de medida")

    if uow.ingredientes.get_by_nombre(data.nombre):
        raise HTTPException(status_code=400, detail="Ya existe un ingrediente con ese nombre")

    if not data.unidad_medida_id >= 1 or not data.unidad_medida_id < 8:
        raise HTTPException(status_code=400, detail="No existe el codigo de unidad ingresado")
    
    unidad = uow.unidades_medida.get_by_id(data.unidad_medida_id)
    if not unidad:
        raise HTTPException(status_code=404, detail="Unidad de medida no encontrada")
    
    with uow:
        nuevo_ingrediente = Ingrediente(
            nombre=data.nombre,
            precio=data.precio,
            cantidad_presentacion= data.cantidad_presentacion,
            es_alergeno=data.es_alergeno,
            unidad_medida_id=data.unidad_medida_id,
        )
        creado = uow.ingredientes.add(nuevo_ingrediente)
        resultado = IngredienteRead.model_validate(creado)

    await ws_manager.broadcast(resultado.model_dump(), "INGREDIENTE-CREADO")
    return resultado


async def desactivate(uow: UnitOfWork, ingrediente_id: int) -> IngredienteRead:
    with uow:
        ing = uow.ingredientes.get_by_id(ingrediente_id)
        if not ing:
            raise HTTPException(status_code=404, detail="Ingrediente no encontrado")

        pis = uow.producto_ingredientes.get_by_ingrediente(ing.id)
        if len(pis) > 0:
            productos_ids = {
                pi.producto_id for pi in pis
            }
            productos = uow.productos.get_by_ids(productos_ids)
            for p in productos:
                p.habilitado = not p.habilitado
                
        ing.habilitado = not p.habilitado

        resultado = IngredienteRead.model_validate(ing)

    await ws_manager.broadcast(resultado.model_dump(), "INGREDIENTE-ESTADO") 
    return resultado    


def eliminar(uow: UnitOfWork, ingrediente_id: int) -> None:
    with uow:
        ing = uow.ingredientes.get_by_id(ingrediente_id)
        if not ing:
            raise HTTPException(status_code=404, detail="Ingrediente no encontrado")

        pis = uow.producto_ingredientes.get_by_ingrediente(ing.id)
        if len(pis) > 0:
            raise HTTPException(status_code=status.HTTP_406_NOT_ACCEPTABLE, detail="No puedes eliminar un ingrediente que es parte de un producto")
                
        uow.ingredientes.delete(ing)