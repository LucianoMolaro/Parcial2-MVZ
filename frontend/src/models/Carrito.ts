import { DetallePedidoRead } from "./DetallePedido";

export interface CarritoState {
  items: DetallePedidoRead[];
  totalUnidades: number;
}