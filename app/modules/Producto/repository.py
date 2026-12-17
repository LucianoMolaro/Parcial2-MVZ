from typing import List, Optional

from sqlalchemy import asc, desc, func
from sqlmodel import Session, select

from app.modules.Filtros.model import TipoOrden
from app.modules.ProductoCategoria.model import ProductoCategoria
from app.modules.ProductoIngrediente.model import ProductoIngrediente
from app.core.Repository import Repository
from app.modules.Producto.model import Producto, ProductoFiltros


class ProductoRepository(Repository[Producto]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, Producto)

    def get_filtrados(self, filtros: ProductoFiltros):
        query = select(self._model)

        if filtros.busqueda:
            query = query.where(Producto.nombre.ilike(f"%{filtros.busqueda}%"))

        if filtros.categoria_id is not None:
            query = query.join(ProductoCategoria).where(
                ProductoCategoria.categoria_id == filtros.categoria_id
            )

        if filtros.precio_menor:
            query = query.where(Producto.precio >= filtros.precio_menor)

        if filtros.precio_mayor:
            query = query.where(Producto.precio <= filtros.precio_mayor)

        if filtros.ingrediente_id is not None:
            query = query.join(ProductoIngrediente).where(
                ProductoIngrediente.ingrediente_id == filtros.ingrediente_id
            )

        if filtros.stock:
            query = query.where(Producto.stock_cantidad > 0)

        if filtros.ordenFecha == TipoOrden.antiguos:
            query = query.order_by(asc(self._model.created_at), asc(self._model.id))
        else:
            query = query.order_by(desc(self._model.created_at), desc(self._model.id))

        if filtros.pagina is None:
            return self._filtrado_all(query)
        else:
            offset = (filtros.pagina - 1) * 10
            return self._session.exec(query.offset(offset).limit(10)).all()

    def nombre_existente(self, nombre: str, es_editar: int | None) -> bool:
        subquery = select(Producto.id).where(
            func.lower(func.trim(Producto.nombre)) == nombre.strip().lower()
        )

        if es_editar is not None:
            subquery = subquery.where(Producto.id != es_editar)

        statement = select(subquery.exists())

        return self._session.exec(statement).one()

    def get_by_ids(self, ids: list[int]) -> list[Producto]:
        statement = select(Producto).where(Producto.id.in_(ids)).with_for_update()
        return self._session.exec(statement).all()

    def get_habilitado(self, id: int) -> Optional[Producto]:
        p = self.get_by_id(id)
        return p if p and p.habilitado else None

    def get_productos_filtrado(self, es_admin: bool, offset: int, limit: int) -> List[Producto]:
        query = select(Producto)
        if not es_admin:
            query = query.where(Producto.habilitado == True)
        return self._session.exec(query.offset(offset).limit(limit)).all()
