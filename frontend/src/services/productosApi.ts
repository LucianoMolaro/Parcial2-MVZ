import { ProductoCreate, ProductoRead, ProductosFiltros } from "../models/Producto";
import { PIFiltros } from "../models/ProductoIngrediente";
import { baseApi } from "./baseApi";

export const obtenerProductos = async(filtros: ProductosFiltros)=>{
    return baseApi(`/productos/filtrados`,{
        params: filtros
    })
}

export const CantidadProductos = async()=>{
    return baseApi("/productos/registros-cantidad")
}

export const crearProducto = async(producto: ProductoCreate)=>{
    return baseApi('/productos/crear', {
        method: 'POST',
        body: JSON.stringify(producto)
    })
}

export const editarProducto = async(producto: ProductoCreate, id_editado: number)=>{
    return baseApi(`/productos/editar/${id_editado}`, {
        method: 'PUT',
        body: JSON.stringify(producto)
    })
}

export const modificarEstadoProducto = async(id: number)=>{
    return baseApi(`/productos/modificar-estado/${id}`, {
        method: 'PATCH'
    })
}

export const eliminarProducto = async(id: number)=>{
    return baseApi(`/productos/eliminar/${id}`,{
        method: 'DELETE'
    })
}

export const obtenerProducto_Ingredientes= async(producto_id: number)=>{
    return baseApi(`/producto_ingredientes/producto/${producto_id}`)
}