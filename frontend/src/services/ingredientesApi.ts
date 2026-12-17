import { IngredienteCreate, IngredienteFiltros, IngredienteRead } from "../models/Ingrediente";
import { baseApi } from "./baseApi";

export const obtenerIngredientes = async (filtros?: IngredienteFiltros): Promise<IngredienteRead[]> => {
    return baseApi("/ingredientes/filtrados",{
        params: filtros
    })
}

export const obtenerTotalIngredientes = async(): Promise<number> => {
    return baseApi('/ingredientes/registros/totales')
}

export const editarIngrediente = async ({ingrediente_id, edicion}: {ingrediente_id: number, edicion: IngredienteCreate}) => {
    return baseApi(`/ingredientes/editar/${ingrediente_id}`, {
        method: "PUT",
        body: JSON.stringify(edicion)
    })
}

export const crearIngrediente = async (ing: IngredienteCreate) => {
    return baseApi(`/ingredientes/crear`, {
        method: "POST",
        body: JSON.stringify(ing)
    })
};

export const desactivarIngrediente = async (ing_id: number) => {
    return baseApi(`/ingredientes/desactivar/${ing_id}`, {
        method: "PUT"
    })
};

export const eliminarIngrediente = async (ing_id: number) => {
    return baseApi(`/ingredientes/eliminar/${ing_id}`, {
        method: "DELETE"
    })
};

