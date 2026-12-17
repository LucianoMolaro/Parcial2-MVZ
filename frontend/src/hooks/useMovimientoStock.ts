import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { obtenerMovimientosFiltrados, registraMovimientoProducto, registrarMovimientoIngrediente } from "../services/movimientosApi";
import { useFeedback } from "../context/FeedbackContext";
import { MovimientosFiltros, MovimientoStockRead } from "../models/MovimientoStock";

export function useMovimientos(filtros: MovimientosFiltros){

    const { data: movimientos } = useQuery<MovimientoStockRead[]>({
        queryKey: ['movimientos', filtros],
        queryFn: () => obtenerMovimientosFiltrados(filtros),
        staleTime: 120000,
        retry: false
    })

    return {
        movimientos
    }
}

export function useMovimientoStockIngrdiente(){
    const queryClient = useQueryClient()
    const { modal } = useFeedback()

    const registrarIngrediente = useMutation({
        mutationFn: registrarMovimientoIngrediente,

        onSuccess: ()=>{
            queryClient.invalidateQueries({queryKey: ['ingredientes']})
        },

        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })


    return {
        registrarIngrediente
    }
}

export function useMovimientoStockProducto(){
    const queryClient = useQueryClient()
    const { modal } = useFeedback()

    const registrarProducto = useMutation({
        mutationFn: registraMovimientoProducto,

        onSuccess: ()=>{
            queryClient.invalidateQueries({queryKey: ['productos']})
        },

        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })


    return {
        registrarProducto
    }
}

