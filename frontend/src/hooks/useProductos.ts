import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ProductoCreate, ProductoIngredienteRead, ProductoRead, ProductosFiltros } from "../models/Producto";
import { CantidadProductos, crearProducto, editarProducto, eliminarProducto, modificarEstadoProducto, obtenerProducto_Ingredientes, obtenerProductos } from "../services/productosApi";
import { useFeedback } from "../context/FeedbackContext";
import { PIFiltros } from "../models/ProductoIngrediente";

export function useProductos(filtros: ProductosFiltros){
    const queryClient = useQueryClient()
    const { toast, modal } = useFeedback() 

    const {data: productos} = useQuery<ProductoRead[]>({
        queryKey: ['productos', filtros],
        queryFn: ()=>obtenerProductos(filtros)
    })

    const { data: cantidad_productos } = useQuery<number>({
        queryKey: ['productos', 'registros'],
        queryFn: CantidadProductos,
        staleTime: 360000,
        retry: false
    })

    const crear = useMutation({
        mutationFn: crearProducto,
        onSuccess: ()=>{
            toast('Producto creado correctamente', 'success')
            queryClient.invalidateQueries({queryKey: ["productos"]})
        },
        onError: (error) => {
            modal(error.message, "Error al crear", "error");
        }
    })

    const editar = useMutation({
        mutationFn: ({producto, id_editado}: {producto: ProductoCreate; id_editado: number}) => editarProducto(producto, id_editado),
        onSuccess: ()=>{
            toast('Producto modificado correctamente', 'success')
            queryClient.invalidateQueries({queryKey: ['productos']})
        },
        onError: (error) => {
            modal(error.message, "Error al editar", "error");
        }
    })

    const modificarEstado = useMutation({
        mutationFn: modificarEstadoProducto,
        onSuccess: (data: ProductoRead)=>{
            toast(`El producto se ${data.habilitado ? "desactivo" : "activo" } correctamente`, "success")
            queryClient.invalidateQueries({queryKey: ["productos"]})
        },
        onError: (error) => {
            modal(error.message, "Error al modificar", "error");
        }
    })

    const eliminar = useMutation({
        mutationFn: eliminarProducto,
        onSuccess: ()=>{
            toast('Producto eliminado correctamente', 'success')
            queryClient.invalidateQueries({queryKey: ["productos"]})
        },
        onError: (error) => {
            modal(error.message, "Error al borrar", "error");
        }
    })

    return {
        productos,
        crear,
        editar, 
        eliminar,
        modificarEstado,
        cantidad_productos
    }

}

export function useProductoIngredientes(producto_id: number | null){
    
    const {data: producto_ingredientes} = useQuery<ProductoIngredienteRead[]>({
        queryKey: ['productos', producto_id],
        queryFn: ()=>obtenerProducto_Ingredientes(producto_id!),
        enabled: !!producto_id
    })

    return {
        producto_ingredientes
    }
}