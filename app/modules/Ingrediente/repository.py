from typing import List, Optional
from sqlalchemy import asc, desc
from sqlmodel import Session, func, select

from app.modules.Filtros.model import TipoOrden
from app.modules.UnidadMedida.model import UnidadMedida
from app.core.Repository import Repository
from app.modules.Ingrediente.model import Ingrediente, IngredientesFiltros

class IngredienteRepository(Repository[Ingrediente]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, Ingrediente)

    def get_filtrados(self, filtros: IngredientesFiltros):
        query = select(self._model)

        if filtros.busqueda:
            query = query.where(Ingrediente.nombre.ilike(f"%{filtros.busqueda}%"))

        if filtros.stock is not None:
            if not filtros.stock:
                query = query.where(Ingrediente.stock_cantidad == 0)
            else:
                query = query.where(Ingrediente.stock_cantidad > 0)

        if filtros.precio_menor:
            query = query.where(Ingrediente.precio > filtros.precio_menor)

        if filtros.precio_mayor:
            query = query.where(Ingrediente.precio < filtros.precio_mayor)    

        if filtros.tipo_unidad is not None:
            query = query.join(UnidadMedida).where(UnidadMedida.tipo == filtros.tipo_unidad)

        if filtros.alergenos is not None:
            query = query.where(Ingrediente.es_alergeno == filtros.alergenos)

        if filtros.ordenFecha == TipoOrden.antiguos:
            query = query.order_by(asc(self._model.created_at), asc(self._model.id))
        else:
            query = query.order_by(desc(self._model.created_at), desc(self._model.id))
        
        if filtros.pagina is None:
            return self._filtrado_all(query)
        else:
            offset = (filtros.pagina - 1) * 10
            return self._session.exec(query.offset(offset).limit(10)).all()


    def get_by_id_locked(self, ingrediente_id: int) -> Optional[Ingrediente]:
        stmt = select(Ingrediente).where(Ingrediente.id == ingrediente_id).with_for_update()
        return self._session.exec(stmt).first()


    def get_in_ids(self, ids: list[int]):
        return self._session.exec(select(Ingrediente).where(Ingrediente.id.in_(ids)).with_for_update()).all()
    
    def get_by_nombre(self, nombre: str):
        return self._session.exec(select(Ingrediente).where(func.lower(Ingrediente.nombre) == nombre.lower())).first()

    def get_all_filtrado(
        self,
        nombre: Optional[str],
        es_alergeno: Optional[bool],
        offset: int,
        limit: int,
    ) -> List[Ingrediente]:
        query = select(Ingrediente)
        if nombre:
            query = query.where(Ingrediente.nombre.contains(nombre))
        if es_alergeno is not None:
            query = query.where(Ingrediente.es_alergeno == es_alergeno)
        return self._session.exec(query.offset(offset).limit(limit)).all()
