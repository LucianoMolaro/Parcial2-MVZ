import { DireccionEntregaRead } from "./DireccionEntrega"
import { Rol } from "./Rol"

export interface UsuarioLogin{
    username: string
    password: string
}

export interface UsuarioReadReduce{
    id: number 
    nombre: string
    apellido: string
}

export interface Usuario{
    id: number
    nombre: string
    apellido: string
    email: string
    celular: number | null
    username: string
    habilitado: boolean
    direcciones: DireccionEntregaRead[]
    rol: Rol
}