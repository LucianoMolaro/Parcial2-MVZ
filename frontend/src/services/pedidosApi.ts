import { PedidoCreate, PedidosFiltros } from "../models/Pedido";
import { baseApi } from "./baseApi";

export const obtenerPedidosFiltrados = async(filtros: PedidosFiltros) => {
    return baseApi("/pedidos/filtrados", {
        params: filtros
    })
}

export const obtenerEstados = async()=>{
    return baseApi("/pedidos/estados")
}

export const obtenerPedidoID = async(id: number) => {
    return baseApi(`/pedidos/completo/${id}`)
}

export const obtenerPedidosUsuario = async(filtros: PedidosFiltros)=>{
    return baseApi("/pedidos/usuario",{
        params: filtros
    })
}

export const obtenerCantidadRegistrosUsuario = async()=>{
    return baseApi("/pedidos/usuario/registros-totales")
}

export const enviarPedido = async(pedido: PedidoCreate) => {
    return baseApi('/pedidos/crear',{
        method: 'POST',
        body: JSON.stringify(pedido)
    })
}

export const avanzarEstadoPedido = async(pedido_id:number) =>{
    return baseApi(`/pedidos/avanzar-estado/${pedido_id}`, {
        method: 'PATCH'
    })
}

export const cancelarPedido = async(pedido_id:number) => {
    return baseApi(`/pedidos/cancelar/${pedido_id}`,{
        method: 'DELETE'
    })
}

export const CantidadPedidos = async()=>{
    return baseApi("/pedidos/registros-totales")
}