import { useEffect, useState } from "react";
import {
  BsBan,
  BsBoxArrowInDown,
  BsExclamationTriangleFill,
  BsPencil,
  BsPencilSquare,
  BsPlus,
  BsPower,
  BsSliders,
  BsTrash,
} from "react-icons/bs";
import { IngredienteFiltros, IngredienteRead } from "../../models/Ingrediente";
import FormularioIngrediente from "../../components/FormularioIngrediente";
import RegistroMovimiento from "../../components/RegistroMovimiento";
import CampoFlotante from "../../components/CampoFlotante";
import { useIgredienteMutations, useIngredientes } from "../../hooks/useIngredientes";
import { TipoMovimiento } from "../../models/MovimientoStock";

/* ========================================================================== */
/*                              CONSTANTES Y HELPERS                          */
/* ========================================================================== */

// ⚠️ Tiene que coincidir con el tamaño de página que usa el back
const REGISTROS_POR_PAGINA = 10;
const DEMORA_BUSQUEDA = 300; // ms

const formatoCantidad = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 });

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();

const claseBotonAccion =
  "flex h-7 w-7 items-center justify-center rounded-full border border-gray-100 bg-[#FAFAFA] text-gray-500 transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]";

const claseBotonPagina =
  "rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200";

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function PaginaIngredientesAdmin() {
  const [filtros, setFiltros] = useState<IngredienteFiltros>({ pagina: 1 });
  const [busqueda, setBusqueda] = useState("");
  const { ingredientes, ingredientes_cantidad, isLoading } = useIngredientes(filtros);
  const { deshabilitar, eliminar } = useIgredienteMutations()

  // Formulario de ingrediente
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [ingredienteEditar, setIngredienteEditar] = useState<IngredienteRead | null>(null);

  // Registro de movimientos: un solo estado con el ingrediente y el tipo
  const [registro, setRegistro] = useState<{ ingrediente: IngredienteRead; tipo: TipoMovimiento } | null>(null);

  const cargando = isLoading || ingredientes === undefined;
  const pagina = filtros.pagina ?? 1;
  const totalPaginas = Math.max(1, Math.ceil((ingredientes_cantidad ?? 0) / REGISTROS_POR_PAGINA));

  // Espera a que el usuario deje de escribir; cada búsqueda nueva vuelve a la página 1
  useEffect(() => {
    const temporizador = setTimeout(() => {
      const valor = busqueda.trim();
      setFiltros((prev) =>
        (prev.busqueda ?? "") === valor ? prev : { ...prev, busqueda: valor, pagina: 1 }
      );
    }, DEMORA_BUSQUEDA);
    return () => clearTimeout(temporizador);
  }, [busqueda]);

  /* ------------------------------ Handlers ------------------------------ */

  const abrirNuevo = () => {
    setIngredienteEditar(null);
    setMostrarFormulario(true);
  };

  const abrirEditar = (ing: IngredienteRead) => {
    setIngredienteEditar(ing);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = () => {
    setMostrarFormulario(false);
    setIngredienteEditar(null);
  };

  const cambiarPagina = (nueva: number) => setFiltros((prev) => ({ ...prev, pagina: nueva }));

  // TODO: conectar con la desactivación de tu hook
  const desactivarIngrediente = async(ing: IngredienteRead) => {
    await deshabilitar.mutateAsync(ing.id)
  };

  const eliminarIngrediente = async(ing_id: number) => {
    await eliminar.mutateAsync(ing_id)
  }

  /* -------------------------------- Render -------------------------------- */

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">

        {/* --- ENCABEZADO Y ACCIÓN DE CREACIÓN --- */}
        <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
          <div className="flex flex-col">
            <h1 className="text-xl font-black tracking-tight text-[#E63946]">Ingredientes</h1>
          </div>

          <button
            type="button"
            onClick={abrirNuevo}
            className="flex items-center gap-1 rounded-full bg-[#1E1E24] py-1.5 pl-4 pr-3 text-xs font-semibold text-white transition-colors hover:bg-[#E63946] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
          >
            Nuevo
            <BsPlus className="h-4 w-4" />
          </button>
        </div>

        {/* --- BÚSQUEDA --- */}
        <div className="rounded-2xl border border-gray-100 bg-white p-2 pt-3 shadow-xs">
          <CampoFlotante
            id="ingredientes-busqueda"
            label="Buscar ingrediente"
            value={busqueda}
            onChange={setBusqueda}
          />
        </div>

        {/* --- LISTADO --- */}
        {cargando ? (
          <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando ingredientes">
            {Array.from({ length: 5 }).map((_, i) => (
              <li
                key={i}
                className="flex animate-pulse items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3"
              >
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="h-3.5 w-1/3 rounded-full bg-gray-100" />
                  <div className="h-3 w-1/4 rounded-full bg-gray-100" />
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <div className="h-5 w-14 rounded-full bg-gray-100" />
                  <div className="h-3 w-10 rounded-full bg-gray-100" />
                </div>
                <div className="flex gap-1.5">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="h-7 w-7 rounded-full bg-gray-100" />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : ingredientes.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
            <span className="text-sm font-medium text-gray-400">
              {filtros.busqueda
                ? `No se encontraron ingredientes para "${filtros.busqueda}".`
                : "No hay ingredientes registrados en el inventario."}
            </span>
            {!filtros.busqueda && (
              <button
                type="button"
                onClick={abrirNuevo}
                className="flex items-center gap-1 rounded-full border border-gray-200 bg-[#FAFAFA] py-1.5 pl-3 pr-2 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703]"
              >
                Crear ingrediente
                <BsPlus className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {ingredientes.map((ing) => {
              const stock = Number(ing.stock_cantidad) || 0;
              const sinStock = stock <= 0;
              const unidad = ing.unidad_medida;

              return (
                <li
                  key={ing.id}
                  className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs transition-colors hover:border-gray-200"
                >
                  {/* Datos */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-[#1E1E24]">{ing.nombre}</h2>
                      {ing.es_alergeno && (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#FFB703]/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          <BsExclamationTriangleFill className="text-[9px]" aria-hidden="true" />
                          Alérgeno
                        </span>
                      )}
                    </div>

                    {unidad && (
                      <span className="truncate text-xs text-gray-400">
                        {unidad.nombre} ({unidad.simbolo}) · {capitalizar(unidad.tipo)}
                      </span>
                    )}
                  </div>

                  {/* Stock */}
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span
                      className={`text-lg font-black leading-none tabular-nums ${sinStock ? "text-[#E63946]" : "text-[#1E1E24]"
                        }`}
                    >
                      {formatoCantidad.format(stock)}
                      {unidad?.simbolo && <span className="ml-0.5 text-xs font-bold">{unidad.simbolo}</span>}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${sinStock ? "text-[#E63946]" : "text-gray-400"}`}
                    >
                      {sinStock ? "Sin stock" : "en stock"}
                    </span>
                  </div>

                  <div className="mx-1 hidden h-8 w-px bg-gray-100 sm:block" aria-hidden="true" />

                  {/* Acciones */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRegistro({ ingrediente: ing, tipo: TipoMovimiento.INGRESO })}
                      title="Registrar ingreso"
                      aria-label={`Registrar ingreso de ${ing.nombre}`}
                      className={`${claseBotonAccion} hover:border-green-500 hover:bg-green-500 hover:text-white`}
                    >
                      <BsBoxArrowInDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setRegistro({ ingrediente: ing, tipo: TipoMovimiento.AJUSTE })}
                      title="Ajustar stock"
                      aria-label={`Ajustar stock de ${ing.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#1E1E24] hover:bg-[#1E1E24] hover:text-white`}
                    >
                      <BsSliders className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirEditar(ing)}
                      title="Editar ingrediente"
                      aria-label={`Editar ${ing.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#FFB703] hover:bg-[#FFB703] hover:text-white`}
                    >
                      <BsPencil className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => desactivarIngrediente(ing)}
                      title="Desactivar del inventario"
                      aria-label={`Desactivar ${ing.nombre}`}
                      className={`${claseBotonAccion} ${ing.habilitado ? "hover:bg-green-500" : "hover:bg-red-500"} hover:bg-[#E63946] hover:text-white`}
                    >
                      <BsPower/>
                    </button>

                    <button
                      type="button"
                      onClick={() => eliminarIngrediente(ing.id)}
                      title="Eliminar categoría"
                      aria-label={`Eliminar ${ing.nombre}`}
                      className={`${claseBotonAccion} hover:border-[#E63946] hover:bg-[#E63946] hover:text-white`}
                    >
                      <BsTrash />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        
      </div>

      {/* --- MODALES --- */}
      <FormularioIngrediente
        isOpen={mostrarFormulario}
        onClose={cerrarFormulario}
        ingredienteEditar={ingredienteEditar}
      />

      <RegistroMovimiento
        isOpen={registro !== null}
        tipo={registro?.tipo}
        ingrediente={registro?.ingrediente}
        onClose={() => setRegistro(null)}
      />
    </div>
  );
}