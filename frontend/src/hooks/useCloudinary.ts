import { useMutation } from "@tanstack/react-query";
import { eliminarImagen, eliminarMultiples, subirImagen, subirMultiples } from "../services/cloudinaryApi";
import { useFeedback } from "../context/FeedbackContext";

export function useCloudinary(){
    const {modal} = useFeedback()

    const subirImg = useMutation({
        mutationFn: subirImagen,

        onError: (error) => {
            modal(error.message, "Error al subir imagen", "error");
        },
    })

    const eliminarImg = useMutation({
        mutationFn: eliminarImagen
    })

    const subirMultiplesArchivosImg = useMutation({
        mutationFn: subirMultiples
    })

    const eliminarMultiplesImg = useMutation({
        mutationFn: eliminarMultiples
    })
    return {
        subirImg,
        eliminarImg: eliminarImg.mutateAsync,
        subirMultiplesArchivosImg: subirMultiplesArchivosImg.mutateAsync,
        eliminarMultiplesImg: eliminarMultiplesImg.mutateAsync
    }
}