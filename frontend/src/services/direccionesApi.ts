import { DireccionEntregaCreate, DireccionEntregaRead } from "../models/DireccionEntrega"
import { baseApi } from "./baseApi"

export const obtenerDirecciones = async(): Promise<DireccionEntregaRead[]> => {
    return await baseApi('/direcciones/usuario')
}

export const direccionesCantidad = async(): Promise<number>=>{
    return await baseApi('/direcciones/usuario/totales')
}

export const crearDireccion = async(direccion: DireccionEntregaCreate)=>{
    return await baseApi('/direcciones/crear', {
        method: 'POST',
        body: JSON.stringify(direccion)
    })
}

export const editarDireccion = async({id_direccion, edicion}: {id_direccion: number, edicion: DireccionEntregaCreate})=>{
    return await baseApi(`/direcciones/editar/${id_direccion}`, {
        method: 'PUT',
        body: JSON.stringify(edicion)
    })
}

export const eliminarDireccion = async(id_direccion: number)=>{
    return await baseApi(`/direcciones/eliminar/${id_direccion}`, {
        method: 'DELETE'
    })
}