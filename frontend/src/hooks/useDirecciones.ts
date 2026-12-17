import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useFeedback } from "../context/FeedbackContext"
import { DireccionEntregaRead } from "../models/DireccionEntrega"
import { crearDireccion, direccionesCantidad, editarDireccion, eliminarDireccion, obtenerDirecciones } from "../services/direccionesApi"

export function useDirecciones(){

    const { data: direcciones } = useQuery<DireccionEntregaRead[]>({
        queryKey: ['direcciones'],
        queryFn: obtenerDirecciones,
        staleTime: 120000,
        retry: false
    })

    const { data: cantidad_registros } = useQuery<number>({
        queryKey: ['direcciones_cantidad'],
        queryFn: direccionesCantidad,
        staleTime: 360000,
        retry: false
    })

    const crear = useMutation({})

    const editar = useMutation({})

    const desactivar = useMutation({})

    const eliminar = useMutation({})

    const obtenerNiveles = useMutation({})

    return{
        direcciones
    }

}

export function useCrearDireccion(){
    const queryClient = useQueryClient()
    const { toast } = useFeedback()
    const crear = useMutation({
        mutationFn: crearDireccion,
        onSuccess: ()=>{
            toast('Direccion guardada correctamente.')
            queryClient.invalidateQueries({queryKey: ['direcciones']})
            queryClient.invalidateQueries({queryKey: ['direcciones_cantidad']})
        }
    })
    return crear    
}

export function useEditarDireccion(){
    const queryClient = useQueryClient()
    const { toast } = useFeedback()
    const editar = useMutation({
        mutationFn: editarDireccion,
        onSuccess: ()=>{
            toast('Direccion editada correctamente.')
            queryClient.invalidateQueries({queryKey: ['direcciones']})
            queryClient.invalidateQueries({queryKey: ['direcciones_cantidad']})
        }
    })
    return editar
}


export function useEliminarDireccion(){
    const queryClient = useQueryClient()
    const { toast } = useFeedback()
    const eliminar = useMutation({
        mutationFn: eliminarDireccion,
        onSuccess: ()=>{
            toast('Direccion eliminada correctamente.')
            queryClient.invalidateQueries({queryKey: ['direcciones']})
            queryClient.invalidateQueries({queryKey: ['direcciones_cantidad']})
        }
    })
    return eliminar
}