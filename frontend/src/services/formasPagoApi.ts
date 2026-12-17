import { baseApi } from "./baseApi"

export const obtenerFormasPago = async()=>{
    return baseApi('/formaspago/todas')
}