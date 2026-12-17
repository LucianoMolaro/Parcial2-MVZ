import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { BsBoxArrowRight, BsCart3, BsList, BsPerson, BsX } from "react-icons/bs";
import { useAuthUser } from "../context/AuthContext";
import { menuitems } from "../models/OpcionesItems";
import { useCarrito } from "../context/CarritoContext";

const SELECTOR_ENFOCABLES = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const obtenerEstilosEnlace = ({ isActive }: { isActive: boolean }) =>
  `block rounded-full px-3 py-2 text-sm font-semibold transition-all duration-200 hover:translate-x-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] ${isActive ? "bg-[#E63946]/5 text-[#E63946]" : "text-[#1E1E24] hover:bg-gray-50"
  }`;

export default function Layout() {
  const { user, logout } = useAuthUser();
  const location = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef<HTMLElement>(null);

  // Derivados del usuario (no hace falta estado + efecto)
  const rol = useMemo(() => user?.rol.codigo ?? "GUEST", [user]);
  const navItems = useMemo(
    () => menuitems.filter((opcion) => opcion.roles.some((r) => r == rol)),
    [rol]
  );
  const esCliente = rol == "CLIENTE";

  // TODO: conectar con el estado del carrito (antes: state.totalUnidades)
  const { state } = useCarrito()
  const totalUnidades = state.totalUnidades;

  // Si la ruta cambia por cualquier motivo (ej. botón atrás), el menú se cierra
  useEffect(() => {
    setMenuAbierto(false);
  }, [location.pathname]);

  // Menú abierto: foco adentro, Escape, Tab atrapado y sin scroll de fondo
  useEffect(() => {
    if (!menuAbierto) return;

    const menu = menuRef.current;
    if (!menu) return;

    const focoAnterior = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const obtenerElementos = () =>
      Array.from(menu.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES));

    obtenerElementos()[0]?.focus();

    const manejarTeclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuAbierto(false);
        return;
      }

      if (e.key !== "Tab") return;

      const elementos = obtenerElementos();
      if (elementos.length === 0) {
        e.preventDefault();
        return;
      }

      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];

      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener("keydown", manejarTeclado);

    return () => {
      document.removeEventListener("keydown", manejarTeclado);
      document.body.style.overflow = overflowPrevio;
      focoAnterior?.focus();
    };
  }, [menuAbierto]);

  return (
    <>
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

          {/* Botón abrir menú (se desvanece al abrir) */}
          <button
            type="button"
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir menú"
            aria-expanded={menuAbierto}
            aria-controls="menu-principal"
            className={`-ml-1.5 flex h-9 w-9 items-center justify-center rounded-full text-2xl text-[#1E1E24] transition-all duration-300 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] ${menuAbierto ? "scale-75 opacity-0" : "scale-100 opacity-100"
              }`}
          >
            <BsList />
          </button>

          {/* Menú desplegable */}
          <div
            className={`fixed inset-0 z-40 transition-all duration-300 ${menuAbierto ? "visible" : "invisible"
              }`}
            aria-hidden={!menuAbierto}
            inert={!menuAbierto}
          >
            {/* Fondo */}
            <div
              className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${menuAbierto ? "opacity-100" : "opacity-0"
                }`}
              onClick={() => setMenuAbierto(false)}
              aria-hidden="true"
            />

            {/* Panel */}
            <nav
              ref={menuRef}
              id="menu-principal"
              aria-label="Navegación principal"
              className={`absolute left-0 top-0 flex h-full w-64 flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${menuAbierto ? "translate-x-0" : "-translate-x-full"
                }`}
            >
              {/* Cabecera del panel: misma altura que el header, X fija arriba a la derecha */}
              <div className="flex h-12 shrink-0 items-center justify-between border-b border-gray-100 px-4">
                <span className="text-sm font-extrabold text-[#1E1E24]">Menú</span>

                <button
                  type="button"
                  onClick={() => setMenuAbierto(false)}
                  aria-label="Cerrar menú"
                  className={`-mr-1.5 flex h-8 w-8 items-center justify-center rounded-full text-2xl text-gray-500 transition-all duration-300 hover:bg-gray-100 hover:text-[#E63946] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] ${menuAbierto ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
                    }`}
                >
                  <BsX />
                </button>
              </div>

              {/* Opciones (scrollean si son muchas) */}
              <div className="flex-1 overflow-y-auto p-3">
                <ul className="flex flex-col gap-1">
                  {navItems.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={obtenerEstilosEnlace}
                        onClick={() => setMenuAbierto(false)}
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pie fijo abajo */}
              {user ? (
                <div className="shrink-0 border-t border-gray-100 p-3">
                  <span className="block truncate px-3 pb-1 text-[11px] text-gray-400">
                    Sesión iniciada como <span className="font-semibold text-gray-500">{user.nombre}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuAbierto(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-sm font-semibold text-[#1E1E24] transition-all duration-200 hover:translate-x-1 hover:bg-red-50 hover:text-[#E63946] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946]"
                  >
                    <BsBoxArrowRight className="text-base" />
                    Cerrar sesión
                  </button>
                </div>
              ) : (
                // En celular el botón de login del header está oculto: se ofrece acá
                <div className="shrink-0 border-t border-gray-100 p-3 sm:hidden">
                  <Link
                    to="/login"
                    onClick={() => setMenuAbierto(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#1E1E24] transition-all duration-200 hover:translate-x-1 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946]"
                  >
                    <BsPerson className="text-base" />
                    Login/Registrarse
                  </Link>
                </div>
              )}
            </nav>
          </div>

          {/* Acciones del header */}
          <div className="flex items-center gap-3">
            {/* Carrito */}
            {esCliente && (
              <Link
                to="/carrito"
                aria-label={totalUnidades > 0 ? `Carrito, ${totalUnidades} productos` : "Carrito"}
                className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#E63946] text-white transition-colors hover:bg-[#E63946]/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
              >
                <BsCart3 className="h-4 w-4" />
                {totalUnidades > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#FFB703] px-0.5 text-[9px] font-bold text-[#1E1E24]">
                    {totalUnidades > 99 ? "99+" : totalUnidades}
                  </span>
                )}
              </Link>
            )}

            {/* Usuario / Login */}
            {user ? (
              <span className="hidden items-center gap-1 rounded-full bg-[#1E1E24] px-3 py-1.5 text-xs font-bold text-white sm:flex">
                <BsPerson className="h-4 w-4" />
                <span className="max-w-32 truncate">{user.nombre}</span>
              </span>
            ) : (
              <Link
                to="/login"
                className="hidden items-center gap-1 rounded-full bg-[#1E1E24] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1E1E24]/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2 sm:flex"
              >
                <BsPerson className="h-4 w-4" />
                <span>Login/Registrarse</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main inert={menuAbierto}>
        <Outlet />
      </main>
    </>
  );
}