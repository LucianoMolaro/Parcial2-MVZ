from datetime import datetime, timezone
from decimal import Decimal
from typing import TYPE_CHECKING, Optional
from sqlmodel import JSON, Column, Field, Relationship, SQLModel

from app.modules.Filtros.model import BaseFiltros
from app.modules.Cloudinary.model import Imagen


if TYPE_CHECKING:
    from app.modules.DetalleProducto.model import DetallePedido
    from app.modules.ProductoCategoria.model import ProductoCategoria
    from app.modules.ProductoIngrediente.model import ProductoIngrediente


class Producto(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

    #Atributos
    nombre: str
    precio: Decimal = Field(max_digits=10, decimal_places=2)
    descripcion: Optional[str] = None
    es_final: bool = Field(default=False)
    stock_cantidad: int = Field(default=0)
    habilitado: bool = Field(default=True)
    imagenes: list["Imagen"] = Relationship()


    #Audit
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc),sa_column_kwargs={"onupdate": lambda: datetime.now(timezone.utc)})

    #Relaciones
    producto_categoria: list["ProductoCategoria"] = Relationship()
    producto_ingrediente: list["ProductoIngrediente"] = Relationship(sa_relationship_kwargs={"cascade": "all, delete-orphan"})

class ProductoFiltros(BaseFiltros):
    categoria_id: int | None = None
    precio_mayor: int | None = None
    precio_menor: int | None = None
    ingrediente_id: int | None = None
    stock: bool = False 

#     export interface ProductosFiltros extends ApiFiltros{
#   categoria_id?: number
#   precio_menor?: number
#   precio_mayor?: number
#   ingrendiente_id?: number
#   producto_final?: boolean 
#   stock?: boolean 
# }   

    # Propiedades calculadas: traducen las tablas intermedias a la forma
    # que espera ProductoSchema, así el service no necesita un _cargar()
    # manual: solo agrega/retorna el Producto y esto lo arma solo.
    # @property
    # def categorias(self) -> list["Categoria"]:
    #     return [link.categoria for link in self.producto_categoria]

    # @property
    # def ingredientes(self) -> list[dict]:
    #     return [
    #         {
    #             "ingrediente_id": link.ingrediente_id,
    #             "nombre": link.ingrediente.nombre,
    #             "unidad_medida_id": link.ingrediente.unidad_medida_id,
    #             "es_alergeno": link.ingrediente.es_alergeno,
    #             "stock_cantidad": link.ingrediente.stock_cantidad,
    #             "es_removible": link.es_removible,
    #             "cantidad": float(link.cantidad),
    #         }
    #         for link in self.producto_ingrediente
    #     ]