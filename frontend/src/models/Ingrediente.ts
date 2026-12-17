import { ApiFiltros } from "./BaseApi";
import { UnidadMedidaRead } from "./UnidadMedida";

export interface IngredienteRead {
  id: number;
  nombre: string;
  precio: number;
  cantidad_presentacion: number;
  unidad_medida: UnidadMedidaRead;
  habilitado: boolean
  es_alergeno: boolean;
  stock_cantidad: number;
}

export interface IngredienteReadReduce {
  id: number;
  nombre: string;
}

export interface IngredienteCreate {
  nombre: string;
  precio: number
  cantidad_presentacion: number
  unidad_medida_id: number;
  es_alergeno: boolean;
}

export interface IngredienteUpdate {
  id: number
  nombre: string;
  precio: number
  unidad_medida_id: number;
  es_alergeno: boolean;
  stock_cantidad: number;
}

export interface IngredienteFiltros extends ApiFiltros {
  busqueda?:string
  precio_mayor?: number 
  precio_menor?: number
  stock?: number
  alergenos?: boolean
  tipo_unidad?: string
}

export interface ResultadoQuery {
  items: IngredienteRead[]
  totales: number
}

export interface IngredienteRemovido{
  id: number
  nombre: string
}



