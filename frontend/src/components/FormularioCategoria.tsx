import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { BsChevronRight, BsImage, BsPlus, BsX, BsXLg } from "react-icons/bs";
import CampoFlotante from "./CampoFlotante";
import CampoSelectFlotante from "./CampoSelectFlotante";
import { CategoriaBreadcrum, CategoriaCreate, CategoriaFiltros, CategoriaRead } from "../models/Categoria";
import { cloudinary as CloudinaryData } from "../models/Cloudinary";
import { useCategorias } from "../hooks/useCategorias";
import { useCloudinary } from "../hooks/useCloudinary";
import { useFeedback } from "../context/FeedbackContext";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoriaEditar: CategoriaRead | null;
  parentId: number | null; // dónde se crea la nueva (null = principales)
}

/* ========================================================================== */
/*                              TIPOS Y CONSTANTES                            */
/* ========================================================================== */

const FORMULARIO_VACIO = {
  nombre: "",
  descripcion: "",
  parent_id: null as number | null,
};

type FormularioCategoria = typeof FORMULARIO_VACIO;
type CampoError = "nombre" | "imagen";
type Errores = Partial<Record<CampoError, string>>;

const CARPETA_CLOUDINARY = "categorias";

const SELECTOR_ENFOCABLES =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* ========================================================================== */
/*                                  HELPERS                                   */
/* ========================================================================== */

const normalizar = (texto: string) =>
  texto.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const mensajeDeError = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "Ocurrió un error inesperado. Intentá nuevamente.";

function validarCategoria(form: FormularioCategoria, tieneImagen: boolean): Errores {
  const errores: Errores = {};

  const nombre = form.nombre.trim();
  if (!nombre) errores.nombre = "El nombre es obligatorio";
  else if (nombre.length < 2) errores.nombre = "Mínimo 2 caracteres";

  if (!tieneImagen) errores.imagen = "La imagen es obligatoria";

  return errores;
}

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function FormularioCategoria({ isOpen, onClose, categoriaEditar, parentId }: ModalProps) {
  /* ---------------------------- Feedback ---------------------------- */
  // ⚠️ Mismas dos funciones que en los otros modales: ajustalas a tu useFeedback.
  const { toast, modal } = useFeedback();
  const avisar = (mensaje: string, tipo: "warning" | "success" = "warning") =>
    toast( mensaje, tipo );
  const mostrarError = (titulo: string, mensaje: string) =>
    modal(mensaje, titulo, "error");

  /* ------------------------- Datos externos ------------------------- */
  const [filtros, setFiltros] = useState<CategoriaFiltros>({});
  const { categorias, crear, editar, obtenerNiveles } = useCategorias(filtros);
  const { subirImg, eliminarImg } = useCloudinary();

  /* ----------------------------- Estado ----------------------------- */
  const [formulario, setFormulario] = useState<FormularioCategoria>(FORMULARIO_VACIO);
  const [arbolCategorias, setArbolCategoria] = useState<CategoriaBreadcrum[]>([]);
  const [original, setOriginal] = useState<CategoriaRead | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);

  // imagen: archivo nuevo elegido (todavía no subido)
  // cloudinaryActual: la imagen que ya está en Cloudinary (la del editar)
  const [imagen, setImagen] = useState<File | null>(null);
  const [cloudinaryActual, setCloudinaryActual] = useState<CloudinaryData | null>(null);
  const [previewLocal, setPreviewLocal] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  const srcImg = previewLocal ?? cloudinaryActual?.url ?? null;
  const tieneImagen = !!imagen || !!cloudinaryActual;

  /* ========================== REINICIO / CARGA ========================== */

  // Cada vez que se abre: se limpia todo y se carga lo que corresponda
  useEffect(() => {
    if (!isOpen) return;

    setArbolCategoria([]);
    setImagen(null);
    setErrores({});
    setGuardando(false);

    let padreInicial: number | null;

    if (categoriaEditar) {
      padreInicial = categoriaEditar.parent_id ?? null;
      setOriginal(categoriaEditar);
      setFormulario({
        nombre: categoriaEditar.nombre,
        descripcion: categoriaEditar.descripcion ?? "",
        parent_id: padreInicial,
      });
      setCloudinaryActual(categoriaEditar.cloudinary ?? null);
    } else {
      padreInicial = parentId;
      setOriginal(null);
      setFormulario({ ...FORMULARIO_VACIO, parent_id: parentId });
      setCloudinaryActual(null);
    }

    setFiltros({ parent_id: padreInicial ?? undefined });
    if (!padreInicial) return;

    let cancelado = false;
    obtenerNiveles
      .mutateAsync(padreInicial)
      .then((niveles) => {
        if (!cancelado) setArbolCategoria(niveles);
      })
      .catch(() => {
        if (!cancelado) avisar("No se pudo cargar la ubicación de la categoría");
      });

    return () => {
      cancelado = true;
    };
    // Se depende del id para no pisar lo que el usuario edita si el padre
    // vuelve a pasar la misma categoría con otra referencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, categoriaEditar?.id, parentId]);

  /* ============================== EFECTOS UI ============================== */

  // Preview del archivo local (se crea y se libera en el mismo efecto)
  useEffect(() => {
    if (!imagen) {
      setPreviewLocal(null);
      return;
    }
    const url = URL.createObjectURL(imagen);
    setPreviewLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [imagen]);

  // Foco inicial, bloqueo de scroll del body y devolución del foco al cerrar
  useEffect(() => {
    if (!isOpen) return;

    const elementoPrevio = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.getElementById("categoria-nombre")?.focus();

    return () => {
      document.body.style.overflow = overflowPrevio;
      elementoPrevio?.focus?.();
    };
  }, [isOpen]);

  // Escape cierra (nunca mientras guarda) y el Tab queda dentro del modal
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const modalActual = modalRef.current;
      const activo = document.activeElement;
      const focoEnEsteModal = modalActual?.contains(activo) || activo === document.body;
      if (!modalActual || !focoEnEsteModal) return;

      if (e.key === "Escape") {
        e.preventDefault();
        if (!guardando) onClose();
        return;
      }

      if (e.key !== "Tab") return;

      const enfocables = Array.from(
        modalActual.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)
      ).filter((el) => el.getClientRects().length > 0);
      if (enfocables.length === 0) return;

      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];

      if (!modalActual.contains(activo)) {
        e.preventDefault();
        primero.focus();
      } else if (e.shiftKey && activo === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && activo === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, guardando, onClose]);

  /* ============================== HANDLERS ============================== */

  const limpiarError = (campo: CampoError) =>
    setErrores((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));

  /* ------------------------------ Ubicación ------------------------------ */

  // Cualquier cambio de nivel actualiza a la vez el breadcrumb, los filtros y el padre
  const irANivel = (arbol: CategoriaBreadcrum[]) => {
    const ultimo = arbol[arbol.length - 1];
    setArbolCategoria(arbol);
    setFiltros({ parent_id: ultimo?.id });
    setFormulario((prev) => ({ ...prev, parent_id: ultimo?.id ?? null }));
  };

  const seleccionarPadre = (valor: string) => {
    const cat = categorias?.find((c) => c.id === Number(valor));
    if (!cat) return;
    irANivel([...arbolCategorias, { id: cat.id, nombre: cat.nombre }]);
  };

  // Una categoría no puede ser hija de sí misma
  const opcionesPadre =
    categorias
      ?.filter((c) => c.id !== original?.id)
      .map((c) => ({ valor: c.id, texto: c.nombre })) ?? [];

  /* ------------------------------- Imagen ------------------------------- */

  const elegirImagen = (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
      avisar("El archivo seleccionado no es una imagen");
      return;
    }

    setImagen(archivo);
    limpiarError("imagen");
  };

  // Si hay un archivo nuevo, se descarta y vuelve la anterior; si no, se quita la anterior.
  // Nada se borra de Cloudinary hasta que el guardado termine bien.
  const quitarImagen = () => {
    if (imagen) setImagen(null);
    else setCloudinaryActual(null);
  };

  const subirImagen = async (archivo: File): Promise<CloudinaryData> => {
    const formData = new FormData();
    formData.append("file", archivo);
    formData.append("folder", CARPETA_CLOUDINARY);
    return await subirImg.mutateAsync(formData);
  };

  /* ------------------------------ Guardado ------------------------------ */

  // categorias = hijas del padre elegido = hermanas de la que se guarda
  const existeNombre = (nombre: string) =>
    categorias?.some((c) => c.id !== original?.id && normalizar(c.nombre) === normalizar(nombre)) ??
    false;

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (guardando) return;

    const erroresEncontrados = validarCategoria(formulario, tieneImagen);
    setErrores(erroresEncontrados);

    if (Object.keys(erroresEncontrados).length > 0) {
      avisar("Revisá los campos marcados antes de guardar");
      return;
    }

    if (existeNombre(formulario.nombre)) {
      avisar(`Ya existe una categoría llamada "${formulario.nombre.trim()}" en este nivel`);
      return;
    }

    setGuardando(true);
    let subida: CloudinaryData | null = null;
    let imagenFinal: CloudinaryData | null = null;

    try {
      if (imagen) subida = await subirImagen(imagen);
      imagenFinal = subida ?? cloudinaryActual;
      if (!imagenFinal) throw new Error("La imagen es obligatoria");

      const datos = {
        nombre: formulario.nombre.trim(),
        descripcion: formulario.descripcion.trim(),
        parent_id: formulario.parent_id,
        cloudinary: imagenFinal,
      };

      if (original) {
        const categoria: CategoriaRead = { ...original, ...datos };
        await editar.mutateAsync(categoria);
      } else {
        const categoria: CategoriaCreate = datos;
        await crear.mutateAsync(categoria);
      }
    } catch (error) {
      // No se guardó: la imagen recién subida no pertenece a nadie
      if (subida) await eliminarImg(subida.public_id).catch(() => {});
      mostrarError(
        original ? "No se pudo editar la categoría" : "No se pudo crear la categoría",
        mensajeDeError(error)
      );
      setGuardando(false);
      return;
    }

    // Guardado OK: recién ahora se borra la imagen anterior, si se reemplazó o se quitó
    const anterior = original?.cloudinary;
    if (anterior && anterior.public_id !== imagenFinal?.public_id) {
      try {
        await eliminarImg(anterior.public_id);
      } catch {
        avisar("La categoría se guardó, pero no se pudo borrar la imagen anterior de Cloudinary");
      }
    }

    avisar(original ? "Categoría actualizada" : "Categoría creada", "success");
    setGuardando(false);
    onClose();
  };

  /* ================================ RENDER ================================ */

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Fondo */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />

      {/* Modal */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-categoria"
        aria-busy={guardando}
        className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl"
      >
        <form
          noValidate
          onSubmit={guardar}
          className="flex max-h-[90vh] flex-col gap-3 overflow-y-auto scrollbar-hide p-5"
        >
          {/* Cabecera */}
          <div className="flex items-start justify-between border-b border-gray-50 pb-2">
            <h2 id="titulo-modal-categoria" className="text-base font-black tracking-tight text-[#1E1E24]">
              {original ? "Editar" : "Nueva"} <span className="text-[#E63946]">Categoría</span>
            </h2>

            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              aria-label="Cerrar"
              className="p-1 text-sm font-black text-gray-400 transition-colors hover:text-[#E63946] disabled:opacity-50"
            >
              <BsXLg />
            </button>
          </div>

          {/* Imagen + nombre + descripción */}
          <div className="flex items-start gap-3">
            {/* Imagen */}
            <div className="flex w-28 shrink-0 flex-col gap-0.5 sm:w-32">
              <div
                className={`group relative aspect-square w-full overflow-hidden rounded-2xl border-2 bg-[#FAFAFA] transition-colors focus-within:border-[#FFB703] ${
                  errores.imagen
                    ? "border-red-300"
                    : srcImg
                      ? "border-gray-100"
                      : "border-dashed border-gray-300 hover:border-[#FFB703]"
                }`}
              >
                <label
                  title={srcImg ? "Cambiar imagen" : "Elegir imagen"}
                  className="flex h-full w-full cursor-pointer items-center justify-center"
                >
                  {srcImg ? (
                    <img src={srcImg} alt="Imagen de la categoría" className="h-full w-full object-cover" />
                  ) : (
                    <BsImage className={`text-3xl ${errores.imagen ? "text-red-300" : "text-gray-300"}`} />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    aria-label={srcImg ? "Cambiar imagen" : "Elegir imagen"}
                    aria-invalid={!!errores.imagen}
                    className="sr-only"
                    onChange={elegirImagen}
                  />
                </label>

                {/* Overlay al pasar el mouse */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                  <BsPlus className="h-7 w-7 text-white" />
                </div>

                {srcImg && (
                  <button
                    type="button"
                    onClick={quitarImagen}
                    title={imagen && cloudinaryActual ? "Volver a la imagen anterior" : "Quitar imagen"}
                    aria-label={imagen && cloudinaryActual ? "Volver a la imagen anterior" : "Quitar imagen"}
                    className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-[#E63946]"
                  >
                    <BsX className="text-base" />
                  </button>
                )}
              </div>

              {errores.imagen && (
                <span className="px-1 text-xs text-red-500">{errores.imagen}</span>
              )}
            </div>

            {/* Nombre y descripción */}
            <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1.5">
              <CampoFlotante
                id="categoria-nombre"
                label="Nombre"
                value={formulario.nombre}
                onChange={(valor) => {
                  setFormulario((prev) => ({ ...prev, nombre: valor }));
                  limpiarError("nombre");
                }}
                error={errores.nombre}
              />

              <CampoFlotante
                id="categoria-descripcion"
                label="Descripción (opcional)"
                multilinea
                value={formulario.descripcion}
                onChange={(valor) => setFormulario((prev) => ({ ...prev, descripcion: valor }))}
              />
            </div>
          </div>

          {/* Ubicación */}
          <div className="flex flex-col gap-2 rounded-2xl border border-gray-100 bg-[#FAFAFA] p-2.5 shadow-xs">
            <span className="px-1 text-sm font-semibold text-gray-600">Ubicación</span>

            {/* Breadcrumb: dónde va a quedar la categoría */}
            <div className="flex items-center justify-between gap-2 px-1">
              <ol className="flex min-w-0 flex-wrap items-center gap-y-1 text-xs font-medium">
                <li className="flex items-center">
                  <button
                    type="button"
                    onClick={() => irANivel([])}
                    className="rounded-md text-gray-500 transition-colors hover:text-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]"
                  >
                    Principales
                  </button>
                </li>

                {arbolCategorias.map((cat, index) => (
                  <li key={cat.id} className="flex items-center">
                    <BsChevronRight className="mx-1 shrink-0 text-[10px] text-gray-300" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => irANivel(arbolCategorias.slice(0, index + 1))}
                      className="rounded-md text-gray-500 transition-colors hover:text-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]"
                    >
                      {cat.nombre}
                    </button>
                  </li>
                ))}

                {/* La categoría que se está guardando, al final */}
                <li className="flex min-w-0 items-center">
                  <BsChevronRight className="mx-1 shrink-0 text-[10px] text-gray-300" aria-hidden="true" />
                  <span className="truncate font-bold text-[#E63946]">
                    {formulario.nombre.trim() || (original ? original.nombre : "Nueva categoría")}
                  </span>
                </li>
              </ol>

              {arbolCategorias.length > 0 && (
                <button
                  type="button"
                  onClick={() => irANivel([])}
                  title="Mover a principales"
                  aria-label="Mover a principales"
                  className="flex shrink-0 items-center justify-center text-gray-400 transition-colors hover:text-[#E63946]"
                >
                  <BsX />
                </button>
              )}
            </div>

            {/* Selector para bajar un nivel */}
            <CampoSelectFlotante
              id="categoria-padre"
              label={opcionesPadre.length > 0 ? "Subcategoría de..." : "Sin subcategorías en este nivel"}
              value=""
              opciones={opcionesPadre}
              onChange={seleccionarPadre}
              disabled={opcionesPadre.length === 0}
            />
          </div>

          {/* Botones */}
          <div className="mt-auto flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="rounded-full border border-gray-200 px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={guardando}
              className="rounded-full bg-[#1E1E24] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#32323c] disabled:opacity-50"
            >
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>

        {/* Capa de carga */}
        {guardando && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-black/40"
          >
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" />
            <span className="sr-only">Guardando...</span>
          </div>
        )}
      </div>
    </div>
  );
}