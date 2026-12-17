from sqlmodel import SQLModel

from Integrador_MVZ.app.modules.Categoria.schema import CategoriaRead
from app.modules.Producto.schema import ProductoRead


class ProductoCategoriaRead(SQLModel):
    producto_id: int
    categoria_id: int
    es_principal: bool