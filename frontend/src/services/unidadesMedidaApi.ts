import { UnidadesMedidaFiltros, UnidadMedidaRead } from "../models/UnidadMedida";
import { baseApi } from "./baseApi";

export const obtenerUnidadesMedida = async (filtros: UnidadesMedidaFiltros): Promise<UnidadMedidaRead[]> => {
    return baseApi("/unidades/medida/filtradas",{
        params: filtros
    })
} 