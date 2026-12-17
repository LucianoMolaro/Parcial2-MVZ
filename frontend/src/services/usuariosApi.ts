import { Usuario } from "../models/Usuario";
import { baseApi } from "./baseApi";

export const obtenerUsuario = async (): Promise<Usuario | null> => {
    return await baseApi("/auth/me");
};

export const ingresarUsuario = async ({username, password } : {username: string, password: string}): Promise<Usuario> => {
    return await baseApi("/auth/login", {
        method: 'POST',
        body: JSON.stringify({ username, password})
    })
};

export const salirUsuario = async() => {
    return await baseApi("/auth/logout", {
        method: 'POST',
    })
}

