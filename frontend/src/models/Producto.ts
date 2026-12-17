import { ApiFiltros } from "./BaseApi";
import { cloudinary } from "./Cloudinary";
import { IngredienteRead } from "./Ingrediente";
import { UnidadMedidaRead } from "./UnidadMedida";

export interface ProductoCreate {
  nombre: string;
  precio: number;
  descripcion: string | null;
  es_final: boolean
  imagenes: cloudinary[]
  producto_ingredientes: ProductoIngredienteCreate[]
  producto_categorias: ProductoCategoriaCreate[]
}

export interface ProductoReadReduce{
  id: number
  nombre: string
}

export interface ProductoIngredienteCreate{
  ingrediente_id: number
  es_removible: boolean
  cantidad: number
  unidad_medida_id: number
}

export interface ProductoCategoriaCreate{
  categoria_id: number
  es_principal: boolean
}

export interface ProductoIngredienteConfig{
  ingrediente: IngredienteRead
  es_removible: boolean 
  cantidad: number | string
  unidad_medida_id: number
}

export interface ProductoIngredienteRead{
  producto_id: number
  ingrediente_id: number
  es_removible: boolean 
  cantidad: number
  unidad_medida_id: number
  unidad_medida: UnidadMedidaRead
  ingrediente: IngredienteRead
}

export interface ProductoRead{
  id: number
  nombre: string
  descripcion: string | null
  precio: number
  imagenes: cloudinary[]
  stock_cantidad: number
  habilitado: boolean
  es_final: boolean
  producto_categoria: ProductoCategoriaRead[]
  producto_ingrediente: ProductoIngredienteRead[]
}

export interface ProductoDetalles{
  id: number
  nombre: string
  imagenes: cloudinary[]
}

export interface ProductoCategoriaRead{
  producto_id: number
  categoria_id: number
  es_principal: boolean
}

export interface ProductosFiltros extends ApiFiltros{
  categoria_id?: number
  precio_menor?: number
  precio_mayor?: number
  ingrendiente_id?: number
  stock?: boolean 
  es_final?: boolean 
}