import { useQuery } from "@tanstack/react-query";
import { obtenerFormasPago } from "../services/formasPagoApi";
import { FormaPagoRead } from "../models/FormaPago";

export function useFormaPago(){
    const { data: formasPago } = useQuery<FormaPagoRead[]>({
        queryKey: ['formasPago'],
        queryFn: obtenerFormasPago
    })

    return {
        formasPago
    }
}