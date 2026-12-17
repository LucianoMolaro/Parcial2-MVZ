import { Routes, Route } from "react-router-dom";
import PaginaLogin from "./pages/Ingreso";
import PaginaCarrito from "./pages/Clientes/CarritoCheckout";
import PaginaPedidos from "./pages/Clientes/MisPedidos";
import PaginaDirecciones from "./pages/Clientes/Direcciones";
import PaginaCategorias from "./pages/Gestion/Categorias";
import PaginaDashboard from "./pages/Gestion/PanelAdmin";
import PrivateRoute from "./PrivateRoute";
import PaginaRegistro from "./pages/Registro";
import PaginaProductosAdmin from "./pages/Gestion/Productos";
import PaginaIngredientesAdmin from "./pages/Gestion/Ingredientes";
import PaginaUsuariosAdmin from "./pages/Gestion/Usuarios";
import PaginaCatalogo from "./pages/Clientes/CatalogoPrincipal";
import PaginaPedidosControl from "./pages/Gestion/PedidosGestion";
import Layout from "./components/Layout";
import Inventario from "./pages/Gestion/MovimientosStock";
import PaginaDetallePedidoAdmin from "./pages/Gestion/DetallesPedidoGestion";
import PaginaDetallePedidoUsuario from "./pages/Clientes/DetallesPedidoUsuario";


export default function App() {
  return (
      <Routes>
        <Route path="login" element={<PaginaLogin />} />
        <Route path="registro" element={<PaginaRegistro />} />
        
        {/* 1. Ruta principal que carga tu Layout con Outlet */}
        <Route path="/" element={<Layout />}>
          
          {/* 2. Todas tus páginas ahora son hijas y no llevan "/" al principio si son relativas */}
          <Route index element={<PaginaCatalogo />} /> {/* Reemplaza a /* para que sea la inicial */}
          
          {/* Rutas protegidas para CLIENTE */}
          <Route path="carrito" element={<PrivateRoute rol={["CLIENTE"]}><PaginaCarrito /></PrivateRoute>} />
          <Route path="usuarios/pedidos" element={<PrivateRoute rol={["CLIENTE"]}><PaginaPedidos /></PrivateRoute>} />
          <Route path="direcciones" element={<PrivateRoute rol={["CLIENTE"]}><PaginaDirecciones /></PrivateRoute>} />
          <Route path="usuario/mis-pedidos/:id" element={<PrivateRoute rol={["CLIENTE"]}><PaginaDetallePedidoUsuario /></PrivateRoute>} />
          
          {/* Rutas de Pedidos */}
          <Route path="control/pedidos" element={<PrivateRoute rol={["PEDIDOS", "ADMIN"]}><PaginaPedidosControl /></PrivateRoute>} />
          <Route path="control/pedido/:id" element={<PrivateRoute rol={["PEDIDOS", "ADMIN"]}><PaginaDetallePedidoAdmin /></PrivateRoute>} />
          {/* <Route path="control/pedidos/:id" element={<PrivateRoute rol={["PEDIDOS", "ADMIN"]}><PaginaDetallePedidoControl /></PrivateRoute>} /> */}
          
          {/* Rutas de Administración */}
          <Route path="admin/ingredientes" element={<PrivateRoute rol={["ADMIN", "STOCK"]}><PaginaIngredientesAdmin /></PrivateRoute>} />
          <Route path="admin/categorias" element={<PaginaCategorias />} />
          <Route path="admin/dashboard" element={<PrivateRoute rol={["ADMIN"]}><PaginaDashboard /></PrivateRoute>} />
          <Route path="admin/productos" element={<PaginaProductosAdmin />} />
          <Route path="movimientos/historial" element={<Inventario />} />
          <Route path="admin/usuarios" element={<PrivateRoute rol={["ADMIN"]}><PaginaUsuariosAdmin /></PrivateRoute>} />
          
        </Route>
      </Routes>
  );
}
