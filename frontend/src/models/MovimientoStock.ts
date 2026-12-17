import { ApiFiltros } from "./BaseApi"
import { IngredienteReadReduce } from "./Ingrediente"
import { PedidoReadReduce } from "./Pedido"
import { ProductoReadReduce } from "./Producto"
import { UnidadMedidaReadReduce } from "./UnidadMedida"

export interface MovimientoStockRead{
    id: number
    stock_anterior: number
    cantidad: number
    stock_nuevo: number
    create_at: string
    tipo: TipoMovimiento
    ingrediente: IngredienteReadReduce | null 
    pedido: PedidoReadReduce | null
    producto: ProductoReadReduce | null
    unidad_medida: UnidadMedidaReadReduce
}

export enum TipoMovimiento{
    INGRESO = "INGRESO",
    EGRESO = "EGRESO",
    AJUSTE = "AJUSTE",
    DEVOLUCION = "DEVOLUCION"
}

export interface MovimientoIngredienteCreate {
    ingrediente_id: number
    cantidad: number
    unidad_medida_id: number
    tipo: TipoMovimiento
}

export interface MovimientoProductoCreate{
    producto_id: number
    cantidad: number
    tipo: TipoMovimiento
}

export interface MovimientosFiltros extends ApiFiltros{
    producto?: boolean
    ingrediente?: boolean
    pedido?: boolean
    fecha?: string
}
