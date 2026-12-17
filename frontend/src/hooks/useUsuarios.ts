// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { ingresarUsuario, obtenerUsuario, salirUsuario } from "../services/usuariosApi";
// import { useFeedback } from "../context/FeedbackContext";
// import { UsuarioLogin } from "../models/Usuario";
// import { useNavigate } from "react-router-dom";
// import { useState } from "react";

// export function useUsuario(){

//     const queryClient = useQueryClient()
//     const { modal , toast } = useFeedback()
//     const navigate = useNavigate()
//     const [paginaInicial, setPaginaInicial] = useState("/")

//     const user = useQuery({
//         queryKey: ['usuario'],
//         queryFn: obtenerUsuario,
//         retry: false,
//     })

//     const login = useMutation({
//         mutationFn: (user: UsuarioLogin) => ingresarUsuario(user),
//         onSuccess: ( usuario )=>{
//             queryClient.setQueryData(['usuario'], usuario)
//             toast(`Sesion iniciada correctamente: ${usuario.nombre}`, "success")
//             return
//         },
//         onError: (error) => {
//             modal(error.message, "Error", "error");
//         },
//     })

//     const logout = useMutation({
//         mutationFn: salirUsuario,
//         onSuccess: ()=>{
//             queryClient.setQueryData(['usuario'], null)
//             toast(`Sesion cerrada correctamente`, "success")
//         },
//         onError: (error) => {
//             modal(error.message, "Error", "error");
//         },
//     })

//     return {
//         ...user,
//         login, 
//         logout
//     }
// }