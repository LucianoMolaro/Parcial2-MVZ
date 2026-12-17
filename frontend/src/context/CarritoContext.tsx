import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  ReactNode,
  Dispatch,
} from "react";

import { CarritoState } from "../models/Carrito";
import { cargarDesdeStorage, CarritoAction, carritoEstadoInicial, carritoReducer, guardarEnStorage } from "../reducers/CarritoReducer";
import { DetallePedidoRead } from "../models/DetallePedido";
import { useWebSocket } from "./WebSocketContext";
import { ProductoRead } from "../models/Producto";

// ==================== Tipos del contexto ====================

interface CarritoContextValue {
  state: CarritoState;
  dispatch: Dispatch<CarritoAction>;
  agregar: (detallePedido: DetallePedidoRead) => void;
  incrementar: (id: number) => void;
  decrementar: (id: number) => void;
  quitarIngrediente: (id: number, ingredienteId: number) => void;
  restaurarIngrediente: (id: number, ingredienteId: number) => void;
  eliminar: (id: number) => void;
  resetear: () => void;
  // getItem: (id: number) => DetallePedidoRead | undefined;
  // cantidadDeItem: (id: number) => number;
  // ingredienteQuitado: (id: number, ingredienteId: number) => boolean;
}

// ==================== Contexto ====================

const CarritoContext = createContext<CarritoContextValue | null>(null);

// ==================== Provider ====================

export function CarritoProvider({ children }: { children: ReactNode }) {
  // Carga el estado desde localStorage al montar (si no hay nada, usa el inicial)
  const [state, dispatch] = useReducer(carritoReducer, carritoEstadoInicial, cargarDesdeStorage);
  const { lastEvent }= useWebSocket()

  useEffect(()=>{
    console.log(lastEvent)
    if(lastEvent?.event_type == "PRODUCTO_ACTUALIZADO"){
      let producto_actualizado:ProductoRead = lastEvent.data 
      dispatch({type: "ACTUALIZAR_PRODUCTO", payload: { producto_actualizado }})
    }
  },[lastEvent])

  // Persiste en localStorage cada vez que el estado cambia
  useEffect(() => {
    guardarEnStorage(state);
  }, [state]);

  const agregar = useCallback((detalle_nuevo: DetallePedidoRead) => {
    dispatch({ type: "AGREGAR", payload: { detalle_nuevo } });
  }, []);

  const incrementar = useCallback((index: number) => {
    dispatch({ type: "INCREMENTAR", payload: { index } });
  }, []);

  const decrementar = useCallback((index: number) => {
    dispatch({ type: "DECREMENTAR", payload: { index } });
  }, []);

  const quitarIngrediente = useCallback((id: number, ingredienteId: number) => {
    dispatch({ type: "QUITAR_INGREDIENTE", payload: { id, ingredienteId } });
  }, []);

  const restaurarIngrediente = useCallback((id: number, ingredienteId: number) => {
    dispatch({ type: "RESTAURAR_INGREDIENTE", payload: { id, ingredienteId } });
  }, []);

  const eliminar = useCallback((index: number) => {
    dispatch({ type: "ELIMINAR", payload: { index } });
  }, []);

  const resetear = useCallback(() => {
    dispatch({ type: "RESETEAR" });
  }, []);

  // const getItem = useCallback(
  //   (id: number) => state.items.find((i: DetallePedidoRead) => i.producto_id === id),
  //   [state.items]
  // );

  // const cantidadDeItem = useCallback(
  //   (id: number) => state.items.find((i: DetallePedidoRead) => i.producto_id === id)?.cantidad ?? 0,
  //   [state.items]
  // );

  // const ingredienteQuitado = useCallback(
  //   (id: number, ingredienteId: number) =>
  //     state.items.find((i: DetallePedidoRead) => i.producto_id === id)?.personalizacion.includes(ingredienteId) ?? false,
  //   [state.items]
  // );

  return (
    <CarritoContext.Provider
      value={{
        state,
        dispatch,
        agregar,
        incrementar,
        decrementar,
        quitarIngrediente,
        restaurarIngrediente,
        eliminar,
        resetear,
        // getItem,
        // cantidadDeItem,
        // ingredienteQuitado,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

// ==================== Hook ====================

export function useCarrito(): CarritoContextValue {
  const ctx = useContext(CarritoContext);
  if (!ctx) throw new Error("useCarrito debe usarse dentro de <CarritoProvider>");
  return ctx;
}

