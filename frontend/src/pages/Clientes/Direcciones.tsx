import { useState } from "react";
import { BsGeoAlt, BsPencil, BsPlus, BsStarFill, BsTrash } from "react-icons/bs";
import { useDirecciones, useEliminarDireccion } from "../../hooks/useDirecciones";
import FormularioDireccion from "../../components/FormularioDireccion";
import { DireccionEntregaRead } from "../../models/DireccionEntrega";
import { useFeedback } from "../../context/FeedbackContext";

const claseBotonAccion =
  "flex h-7 w-7 items-center justify-center rounded-full border border-gray-100 bg-[#FAFAFA] text-gray-500 transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:opacity-50";

const claseBotonSecundario =
  "rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] disabled:opacity-50";

export default function PaginaDirecciones() {
  const { direcciones } = useDirecciones();
  const { mutateAsync: eliminar } = useEliminarDireccion();
  const { modal } = useFeedback();

  const [direccionEditar, setDireccionEditar] = useState<DireccionEntregaRead | null>(null);
  const [formularioOpen, setFormularioOpen] = useState(false);
  const [confirmandoEliminar, setConfirmandoEliminar] = useState<number | null>(null);
  const [eliminando, setEliminando] = useState<number | null>(null);

  const cargando = direcciones === undefined;
  // La principal siempre primero
  const ordenadas = [...(direcciones ?? [])].sort((a, b) => Number(b.es_principal) - Number(a.es_principal));

  const abrirNueva = () => {
    setDireccionEditar(null);
    setFormularioOpen(true);
  };

  const abrirEditar = (dir: DireccionEntregaRead) => {
    setDireccionEditar(dir);
    setFormularioOpen(true);
  };

  const cerrarFormulario = () => {
    setDireccionEditar(null);
    setFormularioOpen(false);
  };

  const confirmarEliminar = async (id: number) => {
    setEliminando(id);
    try {
      await eliminar(id);
    } catch (error) {
      modal(error instanceof Error ? error.message : "No se pudo eliminar la dirección.", "Error");
    } finally {
      setEliminando(null);
      setConfirmandoEliminar(null);
    }
  };

  return (
    <div className="flex w-full justify-center px-4 py-6">
      <div className="flex w-full max-w-2xl flex-col gap-4">

        {/* Encabezado */}
        <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
          <div className="flex flex-col">
            <h1 className="text-xl font-black tracking-tight text-[#1E1E24]">
              Mis <span className="text-[#E63946]">direcciones</span>
            </h1>
            {!cargando && ordenadas.length > 0 && (
              <span className="text-xs font-medium text-gray-400">
                {ordenadas.length} {ordenadas.length === 1 ? "dirección" : "direcciones"}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={abrirNueva}
            className="flex items-center gap-1 rounded-full bg-[#1E1E24] py-1.5 pl-4 pr-3 text-xs font-semibold text-white transition-colors hover:bg-[#E63946] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
          >
            Agregar
            <BsPlus className="h-4 w-4" />
          </button>
        </div>

        {/* Lista */}
        {cargando ? (
          <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando direcciones">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="flex animate-pulse items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3">
                <div className="h-9 w-9 shrink-0 rounded-full bg-gray-100" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="h-3.5 w-1/4 rounded-full bg-gray-100" />
                  <div className="h-3 w-2/5 rounded-full bg-gray-100" />
                </div>
                <div className="flex gap-1.5">
                  <div className="h-7 w-7 rounded-full bg-gray-100" />
                  <div className="h-7 w-7 rounded-full bg-gray-100" />
                </div>
              </li>
            ))}
          </ul>
        ) : ordenadas.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-gray-200 bg-[#FAFAFA] px-4 py-12 text-center">
            <BsGeoAlt className="text-3xl text-gray-300" />
            <span className="text-sm font-medium text-gray-400">No tenés direcciones guardadas.</span>
            <button type="button" onClick={abrirNueva} className={`${claseBotonSecundario} flex items-center gap-1`}>
              Agregar dirección
              <BsPlus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {ordenadas.map((dir) => {
              const confirmando = confirmandoEliminar === dir.id;
              const ocupado = eliminando === dir.id;

              return (
                <li
                  key={dir.id}
                  className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs transition-colors hover:border-gray-200"
                >
                  {/* Ícono */}
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      dir.es_principal ? "bg-[#FFB703]/15 text-[#FFB703]" : "bg-gray-100 text-gray-500"
                    }`}
                    aria-hidden="true"
                  >
                    {dir.es_principal ? <BsStarFill /> : <BsGeoAlt />}
                  </div>

                  {/* Datos */}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-[#1E1E24]">{dir.alias}</h2>
                      {dir.es_principal && (
                        <span className="shrink-0 rounded-full bg-[#FFB703]/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          Principal
                        </span>
                      )}
                    </div>
                    <span className="truncate text-xs text-[#1E1E24]">
                      {dir.calle.trim()} {dir.altura}
                    </span>
                    <span className="truncate text-xs text-gray-400">
                      {dir.ciudad}, {dir.provincia} · CP {dir.codigo_postal}
                    </span>
                  </div>

                  {/* Acciones */}
                  {confirmando ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="hidden text-xs font-semibold text-[#E63946] sm:inline">¿Eliminar?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmandoEliminar(null)}
                        disabled={ocupado}
                        className={claseBotonSecundario}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmarEliminar(dir.id)}
                        disabled={ocupado}
                        className="flex items-center gap-1.5 rounded-full bg-[#E63946] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#E63946]/90 disabled:opacity-50"
                      >
                        {ocupado && (
                          <span
                            aria-hidden="true"
                            className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white"
                          />
                        )}
                        Sí
                      </button>
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => abrirEditar(dir)}
                        title="Editar dirección"
                        aria-label={`Editar ${dir.alias}`}
                        className={`${claseBotonAccion} hover:border-[#FFB703] hover:bg-[#FFB703] hover:text-white`}
                      >
                        <BsPencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmandoEliminar(dir.id)}
                        title="Eliminar dirección"
                        aria-label={`Eliminar ${dir.alias}`}
                        className={`${claseBotonAccion} hover:border-[#E63946] hover:bg-[#E63946] hover:text-white`}
                      >
                        <BsTrash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <FormularioDireccion isOpen={formularioOpen} onClose={cerrarFormulario} DireccionEditar={direccionEditar} />
    </div>
  );
}