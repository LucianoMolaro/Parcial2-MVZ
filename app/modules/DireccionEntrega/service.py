from typing import List
from fastapi import HTTPException

from app.core.UnitOfWork import UnitOfWork
from app.modules.DireccionEntrega.model import DireccionEntrega
from app.modules.DireccionEntrega.schema import DireccionCreate


def get_by_usuario(uow: UnitOfWork, usuario_id: int) -> List[DireccionEntrega]:
    return uow.direcciones.get_by_usuario(usuario_id)

def get_total_registros_usuario(uow: UnitOfWork, usuario_id: int):
    return uow.direcciones.get_total_registros(usuario_id)

def get_by_id(uow: UnitOfWork, direccion_id: int) -> DireccionEntrega:
    d = uow.direcciones.get_habilitada(direccion_id)
    if not d:
        raise HTTPException(status_code=404, detail="Dirección no encontrada")
    return d


def create(uow: UnitOfWork, usuario_id: int, data: DireccionCreate) -> DireccionEntrega:
    with uow:
        direccion = DireccionEntrega(usuario_id=usuario_id, **data.model_dump())
        uow.direcciones.add(direccion)

        if(data.es_principal):
            guardadas = uow.direcciones.get_by_usuario(direccion.usuario_id)
            for dir in guardadas:
                if(dir.id != direccion.id):
                    dir.es_principal = False

    return direccion


def update(uow: UnitOfWork, direccion_id: int, data: DireccionCreate) -> DireccionEntrega:
    with uow:
        direccion = uow._session.get(DireccionEntrega, direccion_id)

        if not direccion:
            raise HTTPException(status_code=409, detail="No se encontro la direccion a editar")

        if(data.es_principal):
            guardadas = uow.direcciones.get_by_usuario(direccion.usuario_id)
            for dir in guardadas:
                if(dir.id != direccion_id):
                    dir.es_principal = False
        
        direccion.alias = data.alias
        direccion.calle = data.calle
        direccion.altura = data.altura
        direccion.ciudad = data.ciudad
        direccion.codigo_postal = data.codigo_postal
        direccion.es_principal = data.es_principal
        direccion.provincia = data.provincia

    return direccion    


def set_principal(uow: UnitOfWork, direccion_id: int, usuario_id: int) -> DireccionEntrega:
    with uow:
        d = uow.direcciones.get_habilitada(direccion_id)
        if not d:
            raise HTTPException(status_code=404, detail="Dirección no encontrada")
        if d.usuario_id != usuario_id:
            raise HTTPException(status_code=403, detail="Sin permiso sobre esta dirección")
        for otra in uow.direcciones.get_principales_by_usuario(usuario_id):
            otra.es_principal = False
        d.es_principal = True
        return d


def delete(uow: UnitOfWork, direccion_id: int):
    with uow:
        direccion = uow._session.get(DireccionEntrega, direccion_id)
        if not direccion:
            raise HTTPException(status_code=404, detail="Dirección no encontrada")
        uow.direcciones.delete(direccion)
    return
