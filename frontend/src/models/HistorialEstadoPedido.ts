import { EstadoPedidoRead } from "./EstadoPedido"

export interface HistorialEstadoPedido {
    estado_desde: EstadoPedidoRead | null
    estado_hacia: EstadoPedidoRead
    created_at: string
}

