import { useState } from "react";
import {
  BsBoxArrowInDown,
  BsChevronLeft,
  BsChevronRight,
  BsImage,
  BsPencil,
  BsPencilSquare,
  BsPlus,
  BsPower,
  BsSliders,
  BsTrash,
} from "react-icons/bs";
import FormularioProducto from "../../components/FormularioProducto";
import RegistroMovimiento from "../../components/RegistroMovimiento";
import { useProductos } from "../../hooks/useProductos";
import { ProductoRead, ProductosFiltros } from "../../models/Producto";
import { TipoMovimiento } from "../../models/MovimientoStock";
import Paginacion from "../../components/Paginacion";

const formatoPrecio = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const formatoCantidad = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 });

const claseBotonAccion =
  "flex h-7 w-7 items-center justify-center rounded-full border border-gray-100 bg-[#FAFAFA] text-gray-500 transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]";

const claseFlechaImagen =
  "absolute top-1/2 z-10 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70 focus:opacity-100 focus:outline-none group-hover:opacity-100";

export default function PaginaProductosAdmin() {
  const [filtrosProductos, setFiltrosProductos] = useState<ProductosFiltros>({ pagina: 1 })
  const { productos, cantidad_productos,  modificarEstado, eliminar} = useProductos(filtrosProductos);
  const cantidadPagina = (cantidad_productos && productos) ? (cantidad_productos / productos.length) : 0

  const [productoEditar, setProductoEditar] = useState<ProductoRead | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [indicesImagenes, setIndicesImagenes] = useState<Record<number, number>>({});
  const [registro, setRegistro] = useState<{ producto: ProductoRead; tipo: TipoMovimiento } | null>(null);

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setProductoEditar(null);
  };

  const moverImagen = (prod: ProductoRead, paso: 1 | -1) => {
    const total = prod.imagenes.length;
    setIndicesImagenes((prev) => ({
      ...prev,
      [prod.id]: ((prev[prod.id] ?? 0) + paso + total) % total,
    }));
  };

  const desactivarProducto = async(id: number)=>{
    await modificarEstado.mutateAsync(id)
  }

  const eliminarProducto = async(id: number)=>{
    await eliminar.mutateAsync(id)
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">

        {/* --- ENCABEZADO --- */}
        <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
          <h1 className="text-xl font-black tracking-tight text-[#E63946]">Productos</h1>

          <button
            type="button"
            onClick={() => {
              setProductoEditar(null);
              setMostrarFormulario(true);
            }}
            className="flex items-center gap-1 rounded-full bg-[#1E1E24] py-1.5 pl-4 pr-3 text-xs font-semibold text-white transition-colors hover:bg-[#E63946] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
          >
            Nuevo
            <BsPlus className="h-4 w-4" />
          </button>
        </div>

        {/* FILTROS
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ...
        </div> */}

        {/* --- LISTADO --- */}
        {productos?.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
            <span className="text-sm font-medium text-gray-400">No hay productos cargados.</span>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {productos?.map((prod) => {
              const totalImagenes = prod.imagenes.length;
              const indice = indicesImagenes[prod.id] ?? 0;
              const imagen = prod.imagenes[indice]?.url;
              const stock = Number(prod.stock_cantidad) || 0;
              const sinStock = stock <= 0;

              return (
                <li
                  key={prod.id}
                  className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs transition-colors hover:border-gray-200"
                >
                  {/* Imágenes */}
                  <div className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAFA]">
                    {imagen ? (
                      <img src={imagen} alt={prod.nombre} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xl text-gray-300">
                        <BsImage />
                      </div>
                    )}

                    {totalImagenes > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => moverImagen(prod, -1)}
                          aria-label="Imagen anterior"
                          className={`${claseFlechaImagen} left-0.5`}
                        >
                          <BsChevronLeft className="h-2.5 w-2.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => moverImagen(prod, 1)}
                          aria-label="Imagen siguiente"
                          className={`${claseFlechaImagen} right-0.5`}
                        >
                          <BsChevronRight className="h-2.5 w-2.5" />
                        </button>

                        {/* Puntos: en cuál imagen está */}
                        <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-0.5" aria-hidden="true">
                          {prod.imagenes.map((_, i) => (
                            <span
                              key={i}
                              className={`h-1 rounded-full transition-all ${i === indice ? "w-2.5 bg-white" : "w-1 bg-white/60"
                                }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Datos */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-[#1E1E24]">{prod.nombre}</h2>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${prod.habilitado ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                          }`}
                      >
                        {prod.habilitado ? "Habilitado" : "Deshabilitado"}
                      </span>
                      {prod.es_final && (
                        <span className="shrink-0 rounded-full bg-[#1E1E24]/5 px-2 py-0.5 text-[10px] font-semibold text-[#1E1E24]">
                          Final
                        </span>
                      )}
                    </div>

                    {prod.descripcion?.trim() && (
                      <p className="line-clamp-1 text-xs text-gray-500" title={prod.descripcion}>
                        {prod.descripcion}
                      </p>
                    )}

                    <span className="text-xs font-bold text-[#E63946]">
                      {formatoPrecio.format(Number(prod.precio) || 0)}
                    </span>
                  </div>

                  {/* Stock */}
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span
                      className={`text-lg font-black leading-none tabular-nums ${sinStock ? "text-[#E63946]" : "text-[#1E1E24]"
                        }`}
                    >
                      {formatoCantidad.format(stock)}
                      <span className="ml-0.5 text-xs font-bold">u</span>
                    </span>
                    <span className={`text-[10px] font-semibold ${sinStock ? "text-[#E63946]" : "text-gray-400"}`}>
                      {sinStock ? "Sin stock" : "en stock"}
                    </span>
                  </div>

                  <div className="mx-1 hidden h-8 w-px bg-gray-100 sm:block" aria-hidden="true" />

                  {/* Acciones */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {prod.es_final && (
                      <>
                        <button
                          type="button"
                          onClick={() => setRegistro({ producto: prod, tipo: TipoMovimiento.INGRESO })}
                          title="Registrar ingreso"
                          aria-label={`Registrar ingreso de ${prod.nombre}`}
                          className={`${claseBotonAccion} hover:border-green-500 hover:bg-green-500 hover:text-white`}
                        >
                          <BsBoxArrowInDown />
                        </button>

                        <button
                          type="button"
                          onClick={() => setRegistro({ producto: prod, tipo: TipoMovimiento.AJUSTE })}
                          title="Ajustar stock"
                          aria-label={`Ajustar stock de ${prod.nombre}`}
                          className={`${claseBotonAccion} hover:border-[#1E1E24] hover:bg-[#1E1E24] hover:text-white`}
                        >
                          <BsSliders />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setProductoEditar(prod);
                        setMostrarFormulario(true);
                      }}
                      title="Editar producto"
                      aria-label={`Editar ${prod.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#FFB703] hover:bg-[#FFB703] hover:text-white`}
                    >
                      <BsPencil />
                    </button>
                    <button
                      type="button"
                      onClick={() => desactivarProducto(prod.id)}
                      title="Desactivar del inventario"
                      aria-label={`Desactivar ${prod.nombre}`}
                      className={`${claseBotonAccion} ${prod.habilitado ? "hover:bg-green-500" : "hover:bg-red-500"} hover:bg-[#E63946] hover:text-white`}
                    >
                      <BsPower />
                    </button>

                    <button
                      type="button"
                      onClick={() => eliminarProducto(prod.id)}
                      title="Eliminar del catálogo"
                      aria-label={`Eliminar ${prod.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#E63946] hover:bg-[#E63946] hover:text-white`}
                    >
                      <BsTrash/>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

         <Paginacion onCambiar={(number) => setFiltrosProductos({ pagina: number })} totalPaginas={cantidadPagina} pagina={filtrosProductos.pagina ? filtrosProductos.pagina : 1} visibles={5} />
      </div>

      {/* --- MODALES --- */}
      <FormularioProducto isOpen={mostrarFormulario} onClose={cerrarFormulario} productoEditar={productoEditar} />

      <RegistroMovimiento
        isOpen={registro !== null}
        tipo={registro?.tipo}
        producto={registro?.producto}
        onClose={() => setRegistro(null)}
      />
    </div>
  );
}