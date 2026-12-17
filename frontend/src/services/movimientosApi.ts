import { MovimientoIngredienteCreate, MovimientoProductoCreate, MovimientosFiltros } from "../models/MovimientoStock";
import { baseApi } from "./baseApi";

export const obtenerMovimientosFiltrados = async(filtros: MovimientosFiltros)=>{
    return baseApi("/inventario/stock")
}

export const registrarMovimientoIngrediente = async(movimiento: MovimientoIngredienteCreate) => {
    return baseApi("/inventario/stock/ingrediente/registrar", {
        method: "POST",
        body: JSON.stringify(movimiento)
    })
}

export const registraMovimientoProducto = async(movimiento: MovimientoProductoCreate) => {
    return baseApi("/inventario/stock/producto/registrar", {
        method: 'POST',
        body: JSON.stringify(movimiento)
    })
}