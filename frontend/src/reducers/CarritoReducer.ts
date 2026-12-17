import { CarritoState } from "../models/Carrito";
import { DetallePedidoRead } from "../models/DetallePedido";
import { ProductoRead } from "../models/Producto";


export type CarritoAction =
  | { type: "AGREGAR"; payload: { detalle_nuevo: DetallePedidoRead } }
  | { type: "INCREMENTAR"; payload: { index: number } }
  | { type: "DECREMENTAR"; payload: { index: number } }
  | { type: "QUITAR_INGREDIENTE"; payload: { id: number; ingredienteId: number } }
  | { type: "RESTAURAR_INGREDIENTE"; payload: { id: number; ingredienteId: number } }
  | { type: "ELIMINAR"; payload: { index: number } }
  | { type: "RESETEAR" }
  | { type: "ACTUALIZAR_PRODUCTO"; payload: { producto_actualizado: ProductoRead }}

// ==================== localStorage ====================

const STORAGE_KEY = "carrito";

export function cargarDesdeStorage(): CarritoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return carritoEstadoInicial;
    return JSON.parse(raw) as CarritoState;
  } catch {
    return carritoEstadoInicial;
  }
}

export function guardarEnStorage(state: CarritoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    console.warn("[Carrito] No se pudo guardar en localStorage");
  }
}

// ==================== Estado inicial ====================

export const carritoEstadoInicial: CarritoState = {
  items: [],
  totalUnidades: 0,
};

// ==================== Helpers ====================

function calcularTotalUnidades(items: DetallePedidoRead[]): number {
  return items.reduce((acc: number, item: DetallePedidoRead) => acc + item.cantidad, 0);
}

// ==================== Reducer ====================

export function carritoReducer(
  state: CarritoState,
  action: CarritoAction
): CarritoState {
  let nuevosItems: DetallePedidoRead[];

  switch (action.type) {

    case "AGREGAR": {
      const nuevo = action.payload.detalle_nuevo;

      const existe = state.items.find(item =>
          item.producto.id === nuevo.producto.id &&
          item.removidos.length === nuevo.removidos.length &&
          item.removidos.every(ingrediente =>
              nuevo.removidos.some(
                  otro => otro.id === ingrediente.id
              )
          )
      );

      if (existe) {
          nuevosItems = state.items.map(item =>
              item === existe
                  ? {
                      ...item,
                      cantidad: item.cantidad + nuevo.cantidad,
                      precio: item.precio + nuevo.precio
                  }
                  : item
          );
      } else {
          nuevosItems = [...state.items, nuevo];
      }

      break;
    }

    case "INCREMENTAR": {
      nuevosItems = state.items.map((item, i) =>
        i === action.payload.index
          ? { ...item, cantidad: item.cantidad + 1, precio: item.precio + ((item.precio/item.cantidad) * 1)}
          : item
      );

      break;
    }

    case "DECREMENTAR": {
      nuevosItems = state.items.map((item, i) =>
        i === action.payload.index && item.cantidad > 1
          ? {
              ...item,
              cantidad: item.cantidad - 1,
              precio: item.precio - (item.precio / item.cantidad)
            }
          : item
      );

      break;
    }

    case "ELIMINAR": {
      nuevosItems = state.items.filter(
        (_, i) => i !== action.payload.index
      );

      break;
    }

    case "ACTUALIZAR_PRODUCTO": {

    console.log(action.payload)
    nuevosItems = state.items.map(item =>
        item.producto.id === action.payload.producto_actualizado.id
            ? {
                ...item,
                producto: action.payload.producto_actualizado,
                precio: action.payload.producto_actualizado.precio * item.cantidad,
            }
            : item
    );
    

    break;
    }

    case "RESTAURAR_INGREDIENTE": {
      // nuevosItems = state.items.map((i: DetallePedidoRead) =>
      //   i.producto_id === action.payload.id
      //     ? { ...i, personalizacion: i.personalizacion.filter((ing: number) => ing !== action.payload.ingredienteId) }
      //     : i
      // );
      // break;
    }

    case "RESETEAR":
      return carritoEstadoInicial;

    default:
      return state;
  }

  return {
    items: nuevosItems,
    totalUnidades: calcularTotalUnidades(nuevosItems),
  };
}