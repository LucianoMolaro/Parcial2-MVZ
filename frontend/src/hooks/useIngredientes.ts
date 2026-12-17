import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IngredienteFiltros, IngredienteRead, ResultadoQuery } from "../models/Ingrediente";
import { crearIngrediente, desactivarIngrediente, editarIngrediente, eliminarIngrediente, obtenerIngredientes, obtenerTotalIngredientes } from "../services/ingredientesApi";
import { useFeedback } from "../context/FeedbackContext";

export function useIngredientes(filtros?: IngredienteFiltros) {
    const queryClient = useQueryClient();

    const { data: ingredientes , isLoading} = useQuery<IngredienteRead[]>({
        queryKey: ["ingredientes", filtros],
        queryFn: () => obtenerIngredientes(filtros),
    });

    const {data: ingredientes_cantidad } = useQuery<number>({
        queryKey: ['ingredientes_cantidad'],
        queryFn: obtenerTotalIngredientes,
        retry: false
    })

    return {
        ingredientes,
        ingredientes_cantidad,
        isLoading
    };
}

export function useIgredienteMutations(){
    const queryClient = useQueryClient()
    const { toast , modal } = useFeedback()

    const crear = useMutation({
        mutationFn: crearIngrediente,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["ingredientes"],
            });
            toast("El ingrediente se creó correctamente", "success")
        },
        onError: (error) => {
            modal(error.message, "Error al crear", "error");
        },
    });

    const editar = useMutation({
        mutationFn: editarIngrediente,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["ingredientes"],
            });
            toast("El ingrediente se actualizó correctamente", "success")
        },
        onError: (error) => {
            modal(error.message, "Error al editar", "error");
        },
    });

    const deshabilitar = useMutation({
        mutationFn: desactivarIngrediente,
        onSuccess: (data: IngredienteRead) => {
            queryClient.invalidateQueries({
                queryKey: ["ingredientes"],
            });
            toast(`El ingrediente se ${data.habilitado ? "desactivo" : "activo" } correctamente`, "success")
        },
        onError: (error) => {
            modal(error.message, "Error al deshabilitar", "error");
        },
    });

    const eliminar = useMutation({
        mutationFn: eliminarIngrediente,
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["ingredientes"],
            });
            toast("El ingrediente se desactivo correctamente", "success")
        },
        onError: (error) => {
            modal(error.message, "Error al eliminar", "error");
        },
    });

    return ({
        crear,
        editar,
        deshabilitar,
        eliminar    
    })
}