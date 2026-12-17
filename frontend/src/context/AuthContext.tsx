import { createContext, ReactNode, useContext, useEffect } from "react";
import { AuthContextType } from "../models/Auth";
import { UsuarioLogin } from "../models/Usuario";
import { useFeedback } from "./FeedbackContext";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ingresarUsuario, obtenerUsuario, salirUsuario } from "../services/usuariosApi";
import { useNavigate } from "react-router-dom";

const AuthUserContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {

    const queryClient = useQueryClient()
    const { modal, toast } = useFeedback()
    const navigate = useNavigate()

    const { data: user , isPending} = useQuery({
        queryKey: ['usuario'],
        queryFn: obtenerUsuario,
        retry: false
    })

    const login = useMutation({
        mutationFn: (user: UsuarioLogin) => ingresarUsuario(user),
        onSuccess: ( usuario ) => {
            queryClient.setQueryData(['usuario'], usuario)
            toast(`Sesion iniciada correctamente: ${usuario.nombre}`, "success")
            switch(usuario.rol.codigo){
              case "ADMIN":
                navigate("/admin/dashboard")
                break

              case "STOCK":
                navigate("/admin/ingredientes")
                break
              
              case "PEDIDOS":
                navigate("/control/pedidos")
                break
              
              default:
                navigate("/catalogo")
                break
            }
        },
        onError: (error) => {
            modal(error.message, "Error", "error");
        },
    })

    const logout = useMutation({
        mutationFn: salirUsuario,
        onSuccess: ()=>{
            queryClient.setQueryData(['usuario'], null)
            toast(`Sesion cerrada correctamente`, "success")
        },
        onError: (error) => {
            modal(error.message, "Error de servidor", "error");
        },
    })

  return (
    <AuthUserContext.Provider value={{ user, login: login.mutateAsync , logout: logout.mutateAsync , isPending}}>
      {children}
    </AuthUserContext.Provider>
  );
};

export const useAuthUser = () => {
  const context = useContext(AuthUserContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro del AuthProvider");
  }
  return context;
};
