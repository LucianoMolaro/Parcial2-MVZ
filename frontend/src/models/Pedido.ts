import { ApiFiltros } from "./BaseApi";
import { DetallePedidoCreate, DetalleProductoRead } from "./DetallePedido";
import { DireccionEntregaRead } from "./DireccionEntrega";
import { FormaPagoPedido } from "./FormaPago";
import { HistorialEstadoPedido } from "./HistorialEstadoPedido";
import { Usuario, UsuarioReadReduce } from "./Usuario";

export interface PedidoCreate {
  forma_pago_codigo: string;
  direccion_entrega_id: number | null;
  notas: string | null;
  codigo_descuento: string | null
  detalles_producto: DetallePedidoCreate[]
}

export interface PedidoRead{
    id: number
    usuario_id: number
    forma_pago_codigo: string
    direccion_entrega: DireccionEntregaRead | null 
    estado_codigo: string
    subtotal: number
    costo_envio: number
    descuento: number
    total: number
    notas: string | null
    created_at: string 
    usuario: UsuarioReadReduce
    forma_pago: FormaPagoPedido 
    init_point: string | null 
}

export interface PedidoCompletoRead{
    id: number
    usuario_id: number
    forma_pago_codigo: string
    direccion_entrega: DireccionEntregaRead | null 
    estado_codigo: string
    subtotal: number
    costo_envio: number
    descuento: number
    total: number
    notas: string | null
    created_at: string 
    usuario: UsuarioReadReduce
    forma_pago: FormaPagoPedido
    detalles_producto: DetalleProductoRead[] 
    historial: HistorialEstadoPedido[]
    init_point: string | null 
}

export interface PedidoReadReduce{
  id: number
  created_at: string
  usuario: UsuarioReadReduce
}

export interface PedidosFiltros extends ApiFiltros{ 
  cliente?: number
  completados?: boolean
}