import { UseMutateAsyncFunction, UseMutateFunction } from "@tanstack/react-query";
import { Usuario, UsuarioLogin } from "./Usuario";

export interface AuthContextType {
  user: Usuario | null | undefined
  login: UseMutateFunction<Usuario, Error, UsuarioLogin, unknown>
  logout: UseMutateAsyncFunction<any, Error, void, unknown>
  isPending: boolean
};