import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { avanzarEstadoPedido, cancelarPedido, CantidadPedidos, enviarPedido, obtenerEstados, obtenerPedidoID, obtenerPedidosFiltrados } from "../services/pedidosApi";
import { useFeedback } from "../context/FeedbackContext";
import { useCarrito } from "../context/CarritoContext";
import { PedidoCompletoRead, PedidoRead, PedidosFiltros } from "../models/Pedido";
import { EstadoPedidoRead } from "../models/EstadoPedido";


export function usePedidosADMIN(filtros: PedidosFiltros){
    const queryClient = useQueryClient()
    const { data: pedidos } = useQuery<PedidoRead[]>({
        queryKey: ['pedidos', filtros],
        queryFn: ()=> obtenerPedidosFiltrados(filtros)
    }) 

    const {data: estados } = useQuery<EstadoPedidoRead[]>({
        queryKey: ["estadosPedido"],
        queryFn: obtenerEstados,

    })

    const { data: cantidad_registros } = useQuery<number>({
        queryKey: ['pedidos', 'registros'],
        queryFn: CantidadPedidos,
        staleTime: 360000,
        retry: false
    })

    const avanzar = useMutation({
        mutationFn: avanzarEstadoPedido,
        onSuccess:()=>{
            queryClient.invalidateQueries({queryKey:["pedidos"]})
        }
    })

    const cancelar = useMutation({
        mutationFn: cancelarPedido,
        onSuccess:()=>{
            queryClient.invalidateQueries({queryKey:["pedidos"]})
        }
    })

    return{ 
        pedidos,
        estados, 
        avanzar,
        cancelar, 
        cantidad_registros
    }
}

export function usePedidoID(id: number ){
    const { data: pedido } = useQuery<PedidoCompletoRead>({
        queryFn: () => obtenerPedidoID(id),
        queryKey: ['pedido_id'], 
    })
    
    return {
        pedido
    }
}

export function usePedidosEnviar(){
    const { resetear } = useCarrito()
    const { modal } =useFeedback()
    const queryClient = useQueryClient()
    const enviar = useMutation({
        mutationFn: enviarPedido,
        onSuccess:(data)=>{
            if (data.init_point) {
                window.location.href = data.init_point;
            }
            else{
                window.location.pathname = "usuarios/pedidos"
            }
            resetear()
                
            queryClient.invalidateQueries({queryKey:["pedidos"]})
        
        },
        onError: (error)=>{
            modal(error.message, "Error al crear", "error")
        }
    })

    return enviar
}