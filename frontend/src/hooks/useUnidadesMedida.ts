import { useQuery } from "@tanstack/react-query"
import { UnidadesMedidaFiltros, UnidadMedidaRead } from "../models/UnidadMedida"
import { obtenerUnidadesMedida } from "../services/unidadesMedidaApi"
import { IngredienteFiltros } from "../models/Ingrediente"

export function useUnidadesMedida(filtros: UnidadesMedidaFiltros){

    const {data: unidadesMedida} = useQuery<UnidadMedidaRead[]>({
        queryKey: ["unidadesMedida", filtros],
        queryFn: () => obtenerUnidadesMedida(filtros)
    })

    return{
        unidadesMedida
    }
}