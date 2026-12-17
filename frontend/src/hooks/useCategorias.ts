import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFeedback } from "../context/FeedbackContext";
import { CategoriaFiltros, CategoriaRead } from "../models/Categoria";
import { CantidadCategorias, crearCategoria, desactivarCategoria, editarCategoria, eliminarCategoria, obtenerCategorias, obtenerNivelesCategoria } from "../services/categoriasApi";


export function useCategorias(filtros: CategoriaFiltros){
    const queryClient = useQueryClient()
    const { toast, modal } = useFeedback()

    const { data: categorias } = useQuery<CategoriaRead[]>({
        queryKey: ['categorias', filtros],
        queryFn: () => obtenerCategorias(filtros),
        staleTime: 120000,
        retry: false
    })

    // const {data: subcategorias} = useQuery<CategoriaRead[]>({
    //     queryKey: ['subcategorias', idseleccion],
    //     queryFn: ()=>obtenerSubcategorias(idseleccion!),
    //     staleTime: 120000,
    //     enabled: !!idseleccion
    // })

    const { data: cantidad_registros } = useQuery<number>({
        queryKey: ['categorias', 'registros'],
        queryFn: CantidadCategorias,
        staleTime: 360000,
        retry: false
    })

    const crear = useMutation({
        mutationFn: crearCategoria,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["categorias"],
            });
            toast('La categoria fue creada correctamente', 'success')
        },

        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })

    const editar = useMutation({
        mutationFn: editarCategoria,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["categorias"],
            });
            toast('La categoria fue editada correctamente', 'success')
        },
        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })

    const desactivar = useMutation({
        mutationFn: desactivarCategoria,
        onSuccess: (cat: CategoriaRead) => {
            queryClient.invalidateQueries({
                queryKey: ["categorias"],
            });
            toast(`La categoria se ${cat.habilitado ?  "activo" : "desactivo" } correctamente`, "success")
        },

        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })

    const eliminar = useMutation({
        mutationFn: eliminarCategoria,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["categorias"],
            });
            toast('La categoria fue eliminada correctamente', 'success')
        },

        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })

    const obtenerNiveles = useMutation({
        mutationFn: obtenerNivelesCategoria
    })

    // const actualizarArbol= (arbol: CategoriaBreadcrum[])=>{
    //     setArbolCategoria(arbol);

    //     // queryClient.invalidateQueries({queryKey: ['subcategorias']})

    //     sessionStorage.setItem(
    //         'arbolcategorias',
    //         JSON.stringify(arbol)
    //     );
    // }


    return{
        categorias,
        cantidad_registros,
        crear,
        editar,
        desactivar,
        eliminar, 
        obtenerNiveles
        // arbolCategorias,
        // idSeleccion,
        // actualizarArbol
    }

}