from sqlmodel import Session, select

from app.core.Repository import Repository
from app.modules.UnidadMedida.model import UnidadMedida, UnidadMedidaFiltros


class UnidadMedidaRepository(Repository[UnidadMedida]):
    def __init__(self, session: Session) -> None:
        super().__init__(session, UnidadMedida)

    def get_xtipo(self, tipo: str):
        return self._session.exec(select(UnidadMedida).where(UnidadMedida.tipo == tipo)).all()

    def get_filtradas(self, filtros: UnidadMedidaFiltros):
        statement = select(UnidadMedida)

        if filtros.busqueda:
            statement = statement.where(UnidadMedida.nombre == filtros.busqueda)

        if filtros.tipo:
            statement = statement.where(UnidadMedida.tipo == filtros.tipo)

        return self._session.exec(statement)