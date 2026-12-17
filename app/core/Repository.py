from typing import Any, Generic, TypeVar, Optional, List, Type
from sqlalchemy import Select, func
from sqlmodel import SQLModel, Session, select, update

T = TypeVar("T", bound=SQLModel)


class Repository(Generic[T]):
   
    def __init__(self, session: Session, model: Type[T]) -> None:
        self._session = session
        self._model = model

    def get_total_registros(self):
        statement = select(func.count()).select_from(self._model)
        return self._session.exec(statement).one()

    def get_all(self) -> List[T]:
        return self._session.exec(select(self._model)).all()

    def _filtrado_all(self, query: Select)-> List[T]:
        return self._session.exec(query).all()

    def get_by_id(self, id: int) -> Optional[T]:
        return self._session.get(self._model, id)

    def add(self, obj: T) -> T:
        self._session.add(obj)
        self._session.flush()
        return obj
    
    def softDelete(self, obj: T) -> None:
        obj.habilitado = False

    def delete(self, obj: T) -> None:
        self._session.delete(obj)
        self._session.flush()
