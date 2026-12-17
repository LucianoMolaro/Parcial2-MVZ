import { ApiFiltros } from "./BaseApi";

export interface UnidadMedidaRead {
  id: number;
  nombre: string;
  simbolo: string;
  tipo: string;
}

export interface UnidadMedidaReadReduce {
  id: number
  simbolo: string
}


export interface UnidadesMedidaFiltros extends ApiFiltros{
  tipo?: string
}