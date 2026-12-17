import { IngredienteRead, IngredienteRemovido } from "./Ingrediente"
import { ProductoDetalles, ProductoRead } from "./Producto"

export interface DetallePedidoRead{
    producto: ProductoRead
    precio: number
    cantidad: number 
    removidos: IngredienteRead[]
}

export interface DetallePedidoCreate{
    producto_id: number
    precio: number
    cantidad: number
    removidos_ids: number[]
}


export interface DetalleProductoRead{
    id: number
    pedido_id: number
    producto_id: number
    precio: number
    cantidad: number
    removidos: IngredienteRemovido[]
    producto: ProductoDetalles
}
