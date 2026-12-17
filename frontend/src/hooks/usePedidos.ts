import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { avanzarEstadoPedido, cancelarPedido, CantidadPedidos, enviarPedido, obtenerCantidadRegistrosUsuario, obtenerEstados, obtenerPedidoID, obtenerPedidosFiltrados, obtenerPedidosUsuario } from "../services/pedidosApi";
import { useFeedback } from "../context/FeedbackContext";
import { useCarrito } from "../context/CarritoContext";
import { PedidoCompletoRead, PedidoRead, PedidosFiltros } from "../models/Pedido";
import { EstadoPedidoRead } from "../models/EstadoPedido";


export function usePedidosADMIN(filtros: PedidosFiltros){
    const queryClient = useQueryClient()
    const { modal } = useFeedback()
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
        },
        onError:(error)=>{
            modal(error.message, "Error al avanzar de estado", "error")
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

export function usePedidoCompleto(id: number) {
  const { data: pedido } = useQuery<PedidoCompletoRead>({
    queryFn: () => obtenerPedidoID(id),
    queryKey: ["pedidos", id],
  });

  return { pedido };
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

export function usePedidosUsuario(filtros: PedidosFiltros){

    const queryClient = useQueryClient()

    const {data: pedidos} = useQuery<PedidoCompletoRead[]>({
        queryKey:["pedidos", "usuarios",filtros],
        queryFn: ()=> obtenerPedidosUsuario(filtros)
    })

    const { data: cantidad_registros } = useQuery<number>({

        queryKey: ["registros", "usuario"],
        queryFn: obtenerCantidadRegistrosUsuario
    })

    return {
        pedidos,
        cantidad_registros
    }
}