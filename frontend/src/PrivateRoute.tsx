import { Navigate } from 'react-router-dom'
import { useAuthUser } from './context/AuthContext'
import { ReactNode } from 'react'
import { useFeedback } from './context/FeedbackContext'
interface Prop{
  children: ReactNode
  rol: string[] 
}


export default function PrivateRoute({ children, rol }: Prop) {
  const { user , isPending} = useAuthUser()
  const { modal } = useFeedback()
  console.log("PRIVATE RENDER:", user);

  if(isPending){
    return null
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  const rolesPermitidos = rol;
  const tieneRol = rolesPermitidos.includes(user.rol.codigo)

  if (rol && !tieneRol) {
    modal("No tienes permiso para ingresar a esta pagina", "Permiso insuficiente", "error")
    return <Navigate to="/" />
  }

  return children
}

