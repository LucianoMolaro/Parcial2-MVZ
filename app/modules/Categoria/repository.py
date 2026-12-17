from typing import Any, List, Optional
from sqlalchemy import asc, desc, func
from sqlmodel import Session, select

from app.modules.Filtros.model import TipoOrden
from app.core.Repository import Repository
from app.modules.Categoria.model import Categoria, CategoriaFiltros


class CategoriaRepository(Repository[Categoria]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, Categoria)


    def get_filtrados(self, filtros: CategoriaFiltros):
        query = select(self._model)

        if filtros.busqueda:
            query = query.where(Categoria.nombre.ilike(f"%{filtros.busqueda}%"))
        
        if filtros.habilitado:
            query = query.where(Categoria.habilitado == True)

        if filtros.ordenFecha == TipoOrden.antiguos:
            query = query.order_by(asc(self._model.created_at), asc(self._model.id))
        else:
            query = query.order_by(desc(self._model.created_at), desc(self._model.id))

        if filtros.parent_id:
            query = query.where(Categoria.parent_id == filtros.parent_id)
        else:
            query = query.where(Categoria.parent_id == None)


        if filtros.pagina is None:
            return self._filtrado_all(query)
        
        else:
            offset = (filtros.pagina - 1) * 10
            return self._session.exec(query.offset(offset).limit(10)).all()

        
    # def get_por_padre(self,  *expressions: Any) -> List[Categoria]:
    #     statement = select(self._model)
    #     if(expressions):
    #         statement = statement.where(*expressions)

    #     return self._session.exec(statement).all()

    # def get_all_habilitadas(self) -> List[Categoria]:
    #     return self._session.exec(select(Categoria).where(Categoria.habilitado == True)).all()

    # def get_habilitada(self, id: int) -> Optional[Categoria]:
    #     c = self.get_by_id(id)
    #     return c if c and c.habilitado else None

    # def get_by_parent(self, parent_id: Optional[int] = None) -> List[Categoria]:
    #     stmt = select(Categoria).where(Categoria.parent_id == parent_id)
    #     return self._session.exec(stmt).all()

    def get_arbol(self, categoria_id: int):
        categoria_actual = self.get_by_id(categoria_id)

        if not categoria_actual:
            return []

        arbol_ruta = []

        while categoria_actual:
            arbol_ruta.append({
                "id": categoria_actual.id,
                "nombre": categoria_actual.nombre
            })

            if categoria_actual.parent_id is None:
                break

            categoria_actual = self.get_by_id(
                categoria_actual.parent_id
            )

        arbol_ruta.reverse()

        return arbol_ruta