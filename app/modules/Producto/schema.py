from decimal import Decimal
from typing import Optional
from sqlmodel import SQLModel
from app.modules.Cloudinary.schema import CloudinaryRead
from app.modules.ProductoIngrediente.schema import ProductoIngredienteRead

class ProductoCarrito(SQLModel):
    id: int
    cantidad: int
    personalizacion: list[int]

class ProductoCategoriaCreate(SQLModel):
    categoria_id: int
    es_principal: bool 

class ProductoCategoriaRead(SQLModel):
    producto_id: int
    categoria_id: int
    es_principal: bool 


class ProductoIngredienteCreate(SQLModel):
    ingrediente_id: int
    unidad_medida_id: int
    cantidad: float
    es_removible: bool

class ProductoReadReduce(SQLModel):
    id: int
    nombre: str

class ProductoDisponibilidadUpdate(SQLModel):
    stock_cantidad: int
    disponible: bool

class ProductoCreate(SQLModel):
    nombre: str
    precio: float
    descripcion: Optional[str] = None
    es_final: bool = False
    imagenes: list[CloudinaryRead]
    producto_ingredientes: list[ProductoIngredienteCreate] = []
    producto_categorias: list[ProductoCategoriaCreate] = []


#     export interface ProductoCreate {
#   nombre: string;
#   precio: number;
#   descripcion: string | null;
#   es_final: boolean
#   imagenes: cloudinary[]
#   categoria_id: number
#   producto_ingrediente: ProductoIngredienteCreate[]
# }

class ProductoRead(SQLModel):
    id: int
    nombre: str
    precio: Decimal
    descripcion: Optional[str] = None
    stock_cantidad: int
    habilitado: bool
    es_final: bool
    imagenes: list[CloudinaryRead] 
    producto_categoria: list[ProductoCategoriaRead] = []
    producto_ingrediente: list[ProductoIngredienteRead] = []

class ProductoDetalles(SQLModel):
    id: int
    nombre: str
    imagenes: list[CloudinaryRead] 

