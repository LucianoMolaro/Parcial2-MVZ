import { useState } from "react";
import {
  BsBan,
  BsBoxArrowInRight,
  BsChevronRight,
  BsImage,
  BsPencil,
  BsPlus,
  BsTrash,
} from "react-icons/bs";
import FormularioCategoria from "../../components/FormularioCategoria";
import { CategoriaBreadcrum, CategoriaFiltros, CategoriaRead } from "../../models/Categoria";
import { useCategorias } from "../../hooks/useCategorias";

/* ========================================================================== */
/*                              CONSTANTES Y HELPERS                          */
/* ========================================================================== */

// ⚠️ Tiene que coincidir con el tamaño de página que usa el back
const REGISTROS_POR_PAGINA = 10;

const formatoFecha = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" });

const formatearFecha = (fecha?: string | null) => {
  if (!fecha) return null;
  // Acepta datetimes de Python: con espacio y con 6 decimales
  const normalizada = fecha.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
  const date = new Date(normalizada);
  return Number.isNaN(date.getTime()) ? null : formatoFecha.format(date);
};

const claseBotonAccion =
  "flex h-7 w-7 items-center justify-center rounded-full border border-gray-100 bg-[#FAFAFA] text-gray-500 transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]";

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function PaginaCategorias() {
  const [arbolCategorias, setArbolCategoria] = useState<CategoriaBreadcrum[]>([]);
  const [filtros, setFiltros] = useState<CategoriaFiltros>({ pagina: 1 });
  const { categorias, cantidad_registros , desactivar, eliminar} = useCategorias(filtros);

  // Formulario
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [categoriaEditar, setCategoriaEditar] = useState<CategoriaRead | null>(null);
  const [parentNueva, setParentNueva] = useState<number | null>(null);

  // línea ~49
  const nivelActual = arbolCategorias[arbolCategorias.length - 1] ?? null;


  const pagina = filtros.pagina ?? 1;
  const totalPaginas = Math.max(1, Math.ceil((cantidad_registros ?? 0) / REGISTROS_POR_PAGINA));
  const cargando = categorias === undefined;

  /* ------------------------------ Navegación ------------------------------ */

  // Cada cambio de nivel vuelve a la página 1
  const irANivel = (arbol: CategoriaBreadcrum[]) => {
    setArbolCategoria(arbol);// dentro de irANivel
    setFiltros((prev) => ({ ...prev, parent_id: arbol[arbol.length - 1]?.id, pagina: 1 }));
  };

  const entrarEn = (cat: CategoriaRead) =>
    irANivel([...arbolCategorias, { id: cat.id, nombre: cat.nombre }]);

  const cambiarPagina = (nueva: number) =>
    setFiltros((prev) => ({ ...prev, pagina: nueva }));

  /* ------------------------------ Formulario ------------------------------ */

  const abrirEditar = (cat: CategoriaRead) => {
    setCategoriaEditar(cat);
    setParentNueva(null);
    setMostrarFormulario(true);
  };

  const abrirNueva = (parentId: number | null) => {
    setCategoriaEditar(null);
    setParentNueva(parentId);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setCategoriaEditar(null);
    setParentNueva(null)
  };

  // TODO: conectar con la eliminación de tu hook (ej. eliminar.mutateAsync(cat.id))

  const desactivarCategoria = async(cat_id: number) => {
    await desactivar.mutateAsync(cat_id)
  };

  const eliminarCategoria = async(cat_id: number) => {
    await eliminar.mutateAsync(cat_id)
  };

  /* -------------------------------- Render -------------------------------- */

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">

        {/* --- ENCABEZADO Y BOTÓN DE ACCIÓN --- */}
        <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
          <div className="flex flex-col">
            <h1 className="text-xl font-black tracking-tight text-[#1E1E24]">
              <span className="text-[#E63946]">Categorías</span>
            </h1>
          </div>

          {/* Crea en el nivel actual: raíz o subcategoría de la que se está viendo */}
          <button
            type="button"

            onClick={()=> setMostrarFormulario(true)}
            className="flex items-center gap-1 rounded-full bg-[#1E1E24] py-1.5 pl-4 pr-3 text-xs font-semibold text-white transition-colors hover:bg-[#E63946] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
          >
            Nueva
            <BsPlus className="h-4 w-4" />
          </button>
        </div>

        {/* --- MIGAS DE PAN --- */}
        <nav
          aria-label="Niveles de categoría"
          className="rounded-2xl border border-gray-100 bg-white px-3 py-2 shadow-xs"
        >
          <ol className="flex flex-wrap items-center gap-y-1 text-sm font-medium">
            <li className="flex items-center">
              <button
                type="button"
                onClick={() => irANivel([])}
                aria-current={!nivelActual ? "page" : undefined}
                className={`rounded-md px-1 transition-colors hover:text-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${
                  !nivelActual ? "font-bold text-[#E63946]" : "text-gray-500"
                }`}
              >
                Principales
              </button>
            </li>

            {arbolCategorias.map((cat, index) => {
              const esUltima = index === arbolCategorias.length - 1;
              return (
                <li key={cat.id} className="flex items-center">
                  <BsChevronRight className="mx-1 shrink-0 text-[10px] text-gray-300" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => irANivel(arbolCategorias.slice(0, index + 1))}
                    aria-current={esUltima ? "page" : undefined}
                    className={`rounded-md px-1 transition-colors hover:text-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${
                      esUltima ? "font-bold text-[#E63946]" : "text-gray-500"
                    }`}
                  >
                    {cat.nombre}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* --- LISTADO --- */}
        {cargando ? (
          <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando categorías">
            {Array.from({ length: 4 }).map((_, i) => (
              <li
                key={i}
                className="flex animate-pulse items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3"
              >
                <div className="h-14 w-14 shrink-0 rounded-xl bg-gray-100" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="h-3.5 w-1/3 rounded-full bg-gray-100" />
                  <div className="h-3 w-1/2 rounded-full bg-gray-100" />
                </div>
                <div className="flex gap-1.5">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="h-7 w-7 rounded-full bg-gray-100" />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : categorias.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
            <span className="text-sm font-medium text-gray-400">
              {nivelActual
                ? `"${nivelActual.nombre}" todavía no tiene subcategorías.`
                : "Todavía no se crearon categorías."}
            </span>
            <button
              type="button"
              onClick={() => abrirNueva(nivelActual?.id ?? null)}
              className="flex items-center gap-1 rounded-full border border-gray-200 bg-[#FAFAFA] py-1.5 pl-3 pr-2 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703]"
            >
              Crear {nivelActual ? "subcategoría" : "categoría"}
              <BsPlus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {categorias.map((cat) => {
              const imagen = cat.cloudinary?.url;
              const descripcion = cat.descripcion?.trim();
              const fechaCreacion = formatearFecha(cat.nombre);

              return (
                <li
                  key={cat.id}
                  className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs transition-colors hover:border-gray-200"
                >
                  {/* Imagen */}
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAFA]">
                    {imagen ? (
                      <img src={imagen} alt={cat.nombre} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xl text-gray-300">
                        <BsImage />
                      </div>
                    )}
                  </div>

                  {/* Datos */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-[#1E1E24]">{cat.nombre}</h2>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          cat.habilitado
                            ? "bg-green-50 text-green-700"
                            : "bg-[#E63946]/10 text-[#E63946]"
                        }`}
                      >
                        {cat.habilitado ? "Habilitada" : "Deshabilitada"}
                      </span>
                    </div>

                    {descripcion && (
                      <p className="line-clamp-1 text-xs text-gray-500" title={descripcion}>
                        {descripcion}
                      </p>
                    )}

                    {fechaCreacion && (
                      <span className="text-[11px] text-gray-400">
                        Creada el <time dateTime={cat.nombre}>{fechaCreacion}</time>
                      </span>
                    )}
                  </div>

                  {/* Acciones */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => abrirEditar(cat)}
                      title="Editar categoría"
                      aria-label={`Editar ${cat.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#FFB703] hover:bg-[#FFB703] hover:text-white`}
                    >
                      <BsPencil/>
                    </button>

                    <button
                      type="button"
                      title="Cambiar estado"
                      onClick={()=> desactivarCategoria(cat.id)}
                      aria-label={`Cambiar estado de categoria`}
                      className={`${claseBotonAccion} ${cat.habilitado ? "hover:bg-red-500" : "hover:bg-green-500" } hover:text-white`}
                    >
                      <BsBan  />
                    </button>

                    <button
                      type="button"
                      onClick={() => eliminarCategoria(cat.id)}
                      title="Eliminar categoría"
                      aria-label={`Eliminar ${cat.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#E63946] hover:bg-[#E63946] hover:text-white`}
                    >
                      <BsTrash />
                    </button>

                    {/* Ingresar: último y destacado */}
                    <button
                      type="button"
                      onClick={() => entrarEn(cat)}
                      title="Ver subcategorías"
                      aria-label={`Ver subcategorías de ${cat.nombre}`}
                      className="ml-1 flex h-7 items-center gap-1 rounded-full border border-[#FFB703]/40 bg-[#FFB703]/10 px-3 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] hover:bg-[#FFB703] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-1 active:scale-95"
                    >
                      <span className="hidden sm:inline">Ingresar</span>
                      <BsBoxArrowInRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* --- PAGINACIÓN --- */}
        {!cargando && totalPaginas > 1 && (
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => cambiarPagina(pagina - 1)}
              disabled={pagina <= 1}
              className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200"
            >
              Anterior
            </button>

            <span className="text-xs font-medium text-gray-500">
              Página <span className="font-bold text-[#1E1E24]">{pagina}</span> de {totalPaginas}
            </span>

            <button
              type="button"
              onClick={() => cambiarPagina(pagina + 1)}
              disabled={pagina >= totalPaginas}
              className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>

      {/* parentId: en qué categoría se crea la nueva (null = raíz) */}
      <FormularioCategoria
        isOpen={mostrarFormulario}
        onClose={cerrarFormulario}
        categoriaEditar={categoriaEditar}
        parentId={parentNueva}
      />
    </div>
  );
}