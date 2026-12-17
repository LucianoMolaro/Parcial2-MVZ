import { ApiFiltros } from "./BaseApi";

export interface ProductoIngredienteRead {
  producto_id: number
  ingrediente_id: number;
  unidad_medida_id: number
  es_removible: boolean;
  cantidad: number;
}

export interface ProductoIngredienteCreate {
  ingrediente_id: number;
  unidad_medida_id: number
  es_removible: boolean;
  cantidad: number;
}

export interface PIFiltros extends ApiFiltros {
  producto_id?: number 
  ingrediente_id?: number
}