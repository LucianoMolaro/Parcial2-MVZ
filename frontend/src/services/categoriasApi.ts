import { CategoriaBreadcrum, CategoriaCreate, CategoriaFiltros, CategoriaRead } from "../models/Categoria"
import { baseApi } from "./baseApi"

export const obtenerCategorias = async(filtros: CategoriaFiltros) => {
    return baseApi(`/categorias/filtradas`, {
        params: filtros
    })
}

export const obtenerSubcategorias = async(id: number) => {
    return baseApi(`/categorias/subcategorias/${id}`)
}

export const CantidadCategorias = async() => {
    return baseApi('/categorias/registros/totales')
}

export const crearCategoria = async(cat: CategoriaCreate) => {
    return baseApi('/categorias/crear', {
        method: "POST",
        body: JSON.stringify(cat)
    })
}

export const editarCategoria = async(cat: CategoriaRead) => {
    return baseApi(`/categorias/editar/${cat.id}`, {
        method: "PUT",
        body: JSON.stringify(cat)
    })
}

export const desactivarCategoria = async(id: number) => {
    return baseApi(`/categorias/cambiar-estado/${id}`, {
        method: "PATCH"
    })
}

export const eliminarCategoria = async(id: number) => {
    return baseApi(`/categorias/eliminar/${id}`, {
        method: "DELETE"
    })
}

export const obtenerNivelesCategoria = async(id: number): Promise<CategoriaBreadcrum[]>=>{
    return baseApi(`/categorias/niveles/${id}`)
}