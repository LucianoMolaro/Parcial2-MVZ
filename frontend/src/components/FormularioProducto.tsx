import { useState, useEffect, useMemo, useRef } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { BsChevronDown, BsChevronRight, BsPlus, BsX, BsXLg } from "react-icons/bs";
import { cloudinary } from "../models/Cloudinary";
import {
  ProductoCategoriaCreate,
  ProductoCategoriaRead,
  ProductoCreate,
  ProductoIngredienteConfig,
  ProductoIngredienteCreate,
  ProductoIngredienteRead,
  ProductoRead,
  ProductosFiltros,
} from "../models/Producto";
import { CategoriaBreadcrum, CategoriaFiltros } from "../models/Categoria";
import { IngredienteFiltros } from "../models/Ingrediente";
import { useIngredientes } from "../hooks/useIngredientes";
import { useCategorias } from "../hooks/useCategorias";
import { useFeedback } from "../context/FeedbackContext";
import { useUnidadesMedida } from "../hooks/useUnidadesMedida";
import { useProductos } from "../hooks/useProductos";
import { useCloudinary } from "../hooks/useCloudinary";
import { UnidadesMedidaFiltros } from "../models/UnidadMedida";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  productoEditar: ProductoRead | null;
}

/* ========================================================================== */
/*                                 CONSTANTES                                 */
/* ========================================================================== */

const conversiones: Record<string, number> = {
  kg: 1,
  g: 0.001,
  l: 1,
  ml: 0.001,
  u: 1,
  doc: 12,
  m2: 1,
};

const MARGEN_SUGERIDO = 1.5;
const MAX_IMAGENES = 6;
const CARPETA_CLOUDINARY = "productos";

// Constante fuera del componente para que la referencia no cambie en cada render
const FILTROS_PRODUCTOS: ProductosFiltros = {};

const FORMULARIO_VACIO = {
  nombre: "",
  precio: "",
  descripcion: "",
  categoria_id: "",
  es_final: false,
};

type CampoError = "nombre" | "precio" | "categoria_id" | "ingredientes" ;
type FormularioProducto = typeof FORMULARIO_VACIO;
type Errores = Partial<Record<CampoError, string>>;
type Ingrediente = ProductoIngredienteConfig["ingrediente"];

const SELECTOR_ENFOCABLES =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* ========================================================================== */
/*                                  HELPERS                                   */
/* ========================================================================== */

// Minúsculas, sin espacios extremos y sin tildes: "Café " === "cafe"
const normalizar = (texto: string) =>
  texto.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const mensajeDeError = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "Ocurrió un error inesperado. Intentá nuevamente.";

function validarProducto(
  form: FormularioProducto,
  ingredientes: ProductoIngredienteConfig[]
): Errores {
  const errores: Errores = {};

  const nombre = form.nombre.trim();
  if (!nombre) errores.nombre = "El nombre es obligatorio";
  else if (nombre.length < 2) errores.nombre = "Mínimo 2 caracteres";

  const precio = form.precio.trim();
  const valorPrecio = Number(precio);
  if (!precio) errores.precio = "El precio es obligatorio";
  else if (!Number.isFinite(valorPrecio) || valorPrecio <= 0) errores.precio = "Debe ser mayor a 0";
  else if (!/^\d+(\.\d{1,2})?$/.test(precio)) errores.precio = "Máximo 2 decimales";

  if (form.es_final) {

  } else {
    if (ingredientes.length === 0) {
      errores.ingredientes = "Agregá al menos un ingrediente o marcá el producto como final";
    } else if (ingredientes.some((pi) => !(Number(pi.cantidad) > 0))) {
      errores.ingredientes = "Todos los ingredientes deben tener una cantidad mayor a 0";
    }
  }

  return errores;
}

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function ModalNuevoProducto({ isOpen, onClose, productoEditar }: ModalProps) {
  /* ---------------------------- Feedback ---------------------------- */
  // ⚠️ Si tu useFeedback tiene otra firma, ajustá SOLO estas dos funciones.
  const { toast, modal } = useFeedback();
  const avisar = (mensaje: string, tipo: "warning" | "success" = "warning") =>
    toast(mensaje, tipo);
  const mostrarError = (titulo: string, mensaje: string) =>
    modal(mensaje, titulo);

  /* ------------------------- Datos externos ------------------------- */
  const [filtrosIngredientes, setFiltrosIngredientes] = useState<IngredienteFiltros>({ busqueda: "" });
  const [filtrosCategoria, setFiltrosCategoria] = useState<CategoriaFiltros>({});
  const [filtrosUnidad, setFiltrosUnidad] = useState<UnidadesMedidaFiltros>({})
  const { ingredientes } = useIngredientes(filtrosIngredientes);
  const { unidadesMedida } = useUnidadesMedida(filtrosUnidad);
  const { categorias, obtenerNiveles } = useCategorias(filtrosCategoria);
  const { productos, crear, editar } = useProductos(FILTROS_PRODUCTOS);
  const { subirMultiplesArchivosImg, eliminarMultiplesImg } = useCloudinary();

  /* ---------------------- Estado del formulario --------------------- */
  const [formularioProducto, setFormularioProducto] = useState<FormularioProducto>(FORMULARIO_VACIO);
  const [productoIngredientes, setProductoIngredientes] = useState<ProductoIngredienteConfig[]>([]);
  const [arbolCategorias, setArbolCategoria] = useState<CategoriaBreadcrum[]>([]);
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);

  /* ----------------------------- Imágenes ---------------------------- */
  // subidasImg:    ya están en Cloudinary y pertenecen al producto (vienen del editar)
  // archivosImg:   archivos locales que todavía NO se subieron
  // eliminadasImg: public_id de imágenes del producto que el usuario quitó.
  //                Se borran de Cloudinary recién cuando el guardado termina bien.
  const [archivosImg, setArchivosImg] = useState<File[]>([]);
  const [subidasImg, setSubidasImg] = useState<cloudinary[]>([]);
  const [eliminadasImg, setEliminadasImg] = useState<string[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  /* ------------------------------- UI -------------------------------- */
  const [mostrarImagenes, setMostrarImagenes] = useState(false);
  const [mostrarIngredientes, setMostrarIngredientes] = useState(false);
  const [abierto, setAbierto] = useState(false); // dropdown del buscador

  const modalRef = useRef<HTMLDivElement>(null);
  const buscadorRef = useRef<HTMLDivElement>(null);
  const panelImagenesRef = useRef<HTMLDivElement>(null);
  const panelIngredientesRef = useRef<HTMLDivElement>(null);
  const ingredientesCargadosRef = useRef(false);

  /* ========================== REINICIO / CARGA ========================== */

  const reiniciarFormulario = () => {
    setFormularioProducto(FORMULARIO_VACIO);
    setProductoIngredientes([]);
    setArbolCategoria([]);
    setFiltrosCategoria({});
    setFiltrosIngredientes({ busqueda: "" });
    setArchivosImg([]);
    setSubidasImg([]);
    setEliminadasImg([]);
    setErrores({});
    setMostrarImagenes(false);
    setMostrarIngredientes(false);
    setAbierto(false);
    ingredientesCargadosRef.current = false;
  };

  // Cada vez que se abre: se limpia todo y, si es edición, se cargan los datos
  useEffect(() => {
    if (!isOpen) return;

    reiniciarFormulario();
    if (!productoEditar) return;

    const categoriaId = productoEditar.producto_categoria.find(pc => pc.es_principal == true)!.categoria_id
    console.log("categoria_editar:", categoriaId)

    setFormularioProducto({
      nombre: productoEditar.nombre,
      precio: String(productoEditar.precio),
      descripcion: productoEditar.descripcion ?? "",
      categoria_id: categoriaId ? String(categoriaId) : "",
      es_final: productoEditar.producto_ingrediente.length > 0 ? false : true,
    });
    // Copia: nunca se toca el array que viene por props
    setSubidasImg([...(productoEditar.imagenes ?? [])]);

    if (!categoriaId) return;

    // Las hijas que se muestran son las de la categoría guardada
    setFiltrosCategoria({ parent_id: categoriaId! });

    let cancelado = false;
    obtenerNiveles
      .mutateAsync(categoriaId)
      .then((niveles) => {
        if (!cancelado) setArbolCategoria(niveles);
        console.log(niveles)
      })
      .catch(() => {
        if (!cancelado) avisar("No se pudo cargar el árbol de la categoría");
      });

    return () => {
      cancelado = true;
    };
    // Se depende del id (no del objeto) para no pisar lo que el usuario edita
    // si el padre vuelve a pasar el mismo producto con otra referencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, productoEditar?.id]);

  // Ingredientes del producto a editar: se cargan cuando la lista completa está disponible
  useEffect(() => {
    if (!isOpen || !productoEditar || ingredientesCargadosRef.current) return;
    if (!ingredientes || filtrosIngredientes.busqueda !== "") return;

    const lista: ProductoIngredienteConfig[] = productoEditar.producto_ingrediente.flatMap((pi) => {
      const ingrediente = ingredientes.find((i) => i.id === pi.ingrediente_id);
      return ingrediente
        ? [{
            ingrediente,
            cantidad: String(pi.cantidad),
            es_removible: pi.es_removible,
            unidad_medida_id: pi.unidad_medida_id,
          }]
        : [];
    });

    setProductoIngredientes(lista);
    ingredientesCargadosRef.current = true;
  }, [isOpen, productoEditar, ingredientes, filtrosIngredientes.busqueda]);

  /* ============================== EFECTOS UI ============================== */

  // Previews de archivos locales
  useEffect(() => {
    const urls = archivosImg.map((archivo) => URL.createObjectURL(archivo));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [archivosImg]);

  // Foco inicial, bloqueo de scroll del body y devolución del foco al cerrar
  useEffect(() => {
    if (!isOpen) return;

    const elementoPrevio = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.getElementById("producto-nombre")?.focus();

    return () => {
      document.body.style.overflow = overflowPrevio;
      elementoPrevio?.focus?.();
    };
  }, [isOpen]);

  // Mantiene el Tab dentro del modal
  const atraparFoco = (e: KeyboardEvent) => {
    if (!modalRef.current) return;

    const enfocables = Array.from(
      modalRef.current.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)
    ).filter((el) => !el.closest("[inert]") && el.getClientRects().length > 0);

    if (enfocables.length === 0) return;

    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    const activo = document.activeElement;

    if (!modalRef.current.contains(activo)) {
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

  // Escape: primero cierra el dropdown, después el modal (nunca mientras guarda)
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      // Si el foco está en otro modal (ej. el de error de useFeedback), no interferir
      const activo = document.activeElement;
      const focoEnEsteModal = modalRef.current?.contains(activo) || activo === document.body;
      if (!focoEnEsteModal) return;

      if (e.key === "Escape") {
        e.preventDefault();
        if (abierto) setAbierto(false);
        else if (!guardando) onClose();
      } else if (e.key === "Tab") {
        atraparFoco(e);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, abierto, guardando, onClose]);

  // Cierra el dropdown de ingredientes al hacer clic afuera
  useEffect(() => {
    if (!abierto) return;

    const onMouseDown = (e: MouseEvent) => {
      if (!buscadorRef.current?.contains(e.target as Node)) setAbierto(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [abierto]);

  // Los paneles cerrados no reciben foco ni clics
  useEffect(() => {
    if (panelImagenesRef.current) panelImagenesRef.current.inert = !mostrarImagenes;
    if (panelIngredientesRef.current) panelIngredientesRef.current.inert = !mostrarIngredientes;
  }, [isOpen, mostrarImagenes, mostrarIngredientes]);

  /* =============================== DERIVADOS =============================== */

  const sugerido = useMemo(() => {
    if (productoIngredientes.length === 0 || !unidadesMedida) return null;

    const costo = productoIngredientes.reduce((total, pi) => {
      const unidadSeleccionada = unidadesMedida.find((u) => u.id === pi.unidad_medida_id);
      const unidadBase = pi.ingrediente.unidad_medida;
      if (!unidadSeleccionada || !unidadBase) return total;

      const factorSeleccionado = conversiones[unidadSeleccionada.simbolo.toLowerCase()];
      const factorBase = conversiones[unidadBase.simbolo.toLowerCase()];
      if (factorSeleccionado === undefined || factorBase === undefined) return total;

      const cantidadBase = Number(pi.cantidad) * (factorSeleccionado / factorBase);
      const costoUnitario =
        Number(pi.ingrediente.precio) / Number(pi.ingrediente.cantidad_presentacion);

      return total + costoUnitario * cantidadBase;
    }, 0);

    return Number.isFinite(costo) && costo > 0 ? costo * MARGEN_SUGERIDO : null;
  }, [productoIngredientes, unidadesMedida]);

  const ingredientesDisponibles = useMemo(
    () =>
      ingredientes?.filter(
        (opcion) => !productoIngredientes.some((pi) => pi.ingrediente.id === opcion.id)
      ) ?? [],
    [ingredientes, productoIngredientes]
  );

  // Primero las que ya están subidas, después las nuevas (mismo orden con el que se guardan)
  const imagenes = [
    ...subidasImg.map((img) => ({
      tipo: "cloudinary" as const,
      key: img.public_id,
      url: img.url,
      public_id: img.public_id,
    })),
    ...previews.map((url, indice) => ({
      tipo: "local" as const,
      key: url,
      url,
      indice,
    })),
  ];
  const totalImagenes = subidasImg.length + archivosImg.length;

  /* ============================== HANDLERS ============================== */

  const limpiarError = (campo: CampoError) =>
    setErrores((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));

  const actualizarFormulario = <K extends keyof FormularioProducto>(
    campo: K,
    valor: FormularioProducto[K]
  ) => setFormularioProducto((prev) => ({ ...prev, [campo]: valor }));

  /* ----------------------------- Categoría ----------------------------- */

  const seleccionarCategoria = (id: number) => {
    const cat = categorias?.find((c) => c.id === id);
    if (!cat) return;

    setArbolCategoria((prev) => [...prev, { id, nombre: cat.nombre }]);
    actualizarFormulario("categoria_id", String(id));
    setFiltrosCategoria({ parent_id: id });
    limpiarError("categoria_id");
  };

  const irANivelCategoria = (index: number) => {
    const cat = arbolCategorias[index];
    if (!cat) return;

    setArbolCategoria(arbolCategorias.slice(0, index + 1));
    actualizarFormulario("categoria_id", String(cat.id));
    setFiltrosCategoria({ parent_id: cat.id });
  };

  const limpiarCategoria = () => {
    setArbolCategoria([]);
    actualizarFormulario("categoria_id", "");
    setFiltrosCategoria({});
  };

  /* ---------------------------- Ingredientes ---------------------------- */

  const alternarEsFinal = () => {
    const esFinal = !formularioProducto.es_final;
    actualizarFormulario("es_final", esFinal);

    if (esFinal) {
      setProductoIngredientes([]);
      setMostrarIngredientes(false);
      setAbierto(false);
      // Lleva el foco al input de stock apenas aparece
      requestAnimationFrame(() => document.getElementById("producto-stock")?.focus());
    }

    limpiarError("ingredientes");
  };

  const agregarIngrediente = (opcion: Ingrediente) => {
    setProductoIngredientes((prev) =>
      prev.some((pi) => pi.ingrediente.id === opcion.id)
        ? prev
        : [...prev, {
            ingrediente: opcion,
            cantidad: "",
            es_removible: false,
            unidad_medida_id: opcion.unidad_medida.id,
          }]
    );
    setFiltrosIngredientes({ busqueda: "" });
    setAbierto(false);
    limpiarError("ingredientes");
  };

  const actualizarIngrediente = (id: number, cambios: Partial<ProductoIngredienteConfig>) => {
    setProductoIngredientes((prev) =>
      prev.map((pi) => (pi.ingrediente.id === id ? { ...pi, ...cambios } : pi))
    );
    limpiarError("ingredientes");
  };

  const quitarIngrediente = (id: number) =>
    setProductoIngredientes((prev) => prev.filter((pi) => pi.ingrediente.id !== id));

  /* ------------------------------ Imágenes ------------------------------ */

  const agregarImagen = (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
      avisar("El archivo seleccionado no es una imagen");
      return;
    }
    if (totalImagenes >= MAX_IMAGENES) {
      avisar(`Máximo ${MAX_IMAGENES} imágenes por producto`);
      return;
    }

    setArchivosImg((prev) => [...prev, archivo]);
  };

  const quitarArchivoLocal = (indice: number) =>
    setArchivosImg((prev) => prev.filter((_, i) => i !== indice));

  // No se borra de Cloudinary acá: solo se marca. Se borra al guardar OK.
  const quitarImagenSubida = (public_id: string) => {
    setEliminadasImg((prev) => [...prev, public_id]);
    setSubidasImg((prev) => prev.filter((img) => img.public_id !== public_id));
  };

  /* ----------------------------- Cloudinary ----------------------------- */

  const subirArchivosMultiples = async (archivos: File[]): Promise<cloudinary[]> => {
    if(archivos.length > 0){
      const formData = new FormData();
      archivos.forEach((a)=>{
        formData.append("files", a)
      })
      formData.append("folder", CARPETA_CLOUDINARY)
      return await subirMultiplesArchivosImg(formData);
    }else{
      return []
    }
  };

  const eliminarMultiplesImagenes = async (public_ids: string[])=>{
    return await eliminarMultiplesImg(public_ids)
  }

  /* ------------------------------ Guardado ------------------------------ */

  const existeNombre = (nombre: string) =>
    productos?.some(
      (p) => p.id !== productoEditar?.id && normalizar(p.nombre) === normalizar(nombre)
    ) ?? false;

  const ingredientesParaEnviar = (): ProductoIngredienteCreate[] =>
    formularioProducto.es_final
      ? []
      : productoIngredientes.map((pi) => ({
          ingrediente_id: pi.ingrediente.id,
          cantidad: Number(pi.cantidad),
          es_removible: pi.es_removible,
          unidad_medida_id: pi.unidad_medida_id,
        }));

  const categoriasParaEnviar = (): ProductoCategoriaCreate[] =>
    arbolCategorias.map((pc): ProductoCategoriaCreate => ({
        categoria_id: pc.id,
        es_principal: pc.id == Number(formularioProducto.categoria_id)
      }));

  const guardarNuevo = async (producto: ProductoCreate) => {
    return await crear.mutateAsync(producto);
  };

  const guardarEdicion = async (producto: ProductoCreate, id_editado: number) => {
    return await editar.mutateAsync({producto, id_editado});
  };

  const subirFormulario = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (guardando) return;

    const erroresEncontrados = validarProducto(formularioProducto, productoIngredientes);
    setErrores(erroresEncontrados);

    if (Object.keys(erroresEncontrados).length > 0) {
      avisar("Completa los campos obligatorios");
      return;
    }

    if (existeNombre(formularioProducto.nombre)) {
      avisar(`Ya existe un producto llamado "${formularioProducto.nombre.trim()}"`);
      return;
    }

    setGuardando(true);
    let nuevas: cloudinary[] = [];

    try {
      console.log("subidas:", archivosImg)
      nuevas = await subirArchivosMultiples(archivosImg);
      const imagenesFinales = [...subidasImg, ...nuevas];

      const producto: ProductoCreate = {
        nombre: formularioProducto.nombre.trim(),
        descripcion: formularioProducto.descripcion.trim(),
        precio: Number(formularioProducto.precio),
        es_final: formularioProducto.es_final,
        imagenes: imagenesFinales,
        producto_ingredientes: ingredientesParaEnviar(),
        producto_categorias: categoriasParaEnviar(),
      };

      if (productoEditar) await guardarEdicion(producto, productoEditar.id);
      else await guardarNuevo(producto);
    } catch (error) {
      // El producto no se guardó: las imágenes recién subidas no pertenecen a nadie.
      // Las que venían del editar (subidasImg) NO se tocan.
      await eliminarMultiplesImagenes(nuevas.map((img) => img.public_id));
      mostrarError(
        productoEditar ? "No se pudo editar el producto" : "No se pudo crear el producto",
        mensajeDeError(error)
      );
      setGuardando(false);
      return;
    }

    // Guardado OK: recién ahora se borran las imágenes que el usuario quitó
    console.log("eliminaddas img:", eliminadasImg)
    await eliminarMultiplesImagenes(eliminadasImg)

    avisar(productoEditar ? "Producto actualizado" : "Producto creado", "success");
    setGuardando(false);
    onClose();
  };

  /* ================================ RENDER ================================ */

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Fondo */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />

      {/* Modal completo */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-producto"
        aria-busy={guardando}
        className="relative z-10 max-h-[90vh] max-w-[90vw] overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-xl"
      >
        <div className="flex max-h-[90vh] items-stretch overflow-auto scrollbar-hide p-5">

          {/* ================= FORMULARIO PRINCIPAL ================= */}
          <div className="flex w-[min(30rem,calc(90vw-2.5rem))] shrink-0 flex-col gap-2">

            {/* Cabecera */}
            <div className="flex items-start justify-between border-b border-gray-50 pb-2">
              <h2 id="titulo-modal-producto" className="text-base font-black tracking-tight text-[#1E1E24]">
                {productoEditar ? "Editar" : "Nuevo"}{" "}
                <span className="text-[#E63946]">Producto</span>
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

            <form noValidate className="flex flex-1 flex-col gap-2" onSubmit={subirFormulario}>

              {/* Nombre y precio */}
              <div className="flex w-full min-w-0 items-start gap-2 pt-1.5">
                <CampoFlotante
                  id="producto-nombre"
                  label="Nombre"
                  value={formularioProducto.nombre}
                  onChange={(valor) => {
                    actualizarFormulario("nombre", valor);
                    limpiarError("nombre");
                  }}
                  error={errores.nombre}
                  className="flex-[6]"
                />

                <div className="flex min-w-0 flex-[4] flex-col gap-0.5">
                  <CampoFlotante
                    id="producto-precio"
                    label="Precio"
                    tipo="number"
                    step="0.01"
                    min={0}
                    value={formularioProducto.precio}
                    onChange={(valor) => {
                      actualizarFormulario("precio", valor);
                      limpiarError("precio");
                    }}
                    error={errores.precio}
                  />
                  {sugerido !== null && !errores.precio && (
                    <span className="px-3 text-[10px] text-orange-400">
                      Sugerido: {sugerido.toFixed(2)}$
                    </span>
                  )}
                </div>
              </div>

              {/* Descripción */}
              <CampoFlotante
                id="producto-descripcion"
                label="Descripción"
                multilinea
                value={formularioProducto.descripcion}
                onChange={(valor) => actualizarFormulario("descripcion", valor)}
              />

              {/* Selector de subcategorías */}
              <div
                className={`space-y-2 rounded-2xl border bg-[#FAFAFA] p-2.5 shadow-xs ${
                  errores.categoria_id ? "border-red-300" : "border-gray-100"
                }`}
              >
                <span id="label-categoria" className="block px-2 text-sm font-semibold text-gray-600">
                  Categoría
                </span>

                {/* Breadcrumb + botón limpiar */}
                {arbolCategorias.length > 0 && (
                  <div className="flex items-center justify-between gap-2 px-2">
                    <ol className="flex flex-wrap items-center text-xs font-medium text-[#1E1E24]">
                      {arbolCategorias.map((cat, index) => {
                        const esUltima = index === arbolCategorias.length - 1;
                        return (
                          <li key={cat.id} className="flex items-center">
                            {index > 0 && <BsChevronRight className="mx-1.5 shrink-0 text-gray-400" />}
                            <button
                              type="button"
                              onClick={() => irANivelCategoria(index)}
                              aria-current={esUltima ? "true" : undefined}
                              className={`transition-colors hover:text-[#FFB703] ${esUltima ? "font-semibold" : ""}`}
                            >
                              {cat.nombre}
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    <button
                      type="button"
                      onClick={limpiarCategoria}
                      aria-label="Quitar categoría"
                      title="Quitar categoría"
                      className="flex shrink-0 items-center justify-center text-gray-400 transition-colors hover:text-red-500"
                    >
                      <BsX />
                    </button>
                  </div>
                )}

                {/* Selector */}
                <select
                  aria-labelledby="label-categoria"
                  value=""
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    if (id) seleccionarCategoria(id);
                  }}
                  disabled={!categorias?.length}
                  className="w-full cursor-pointer rounded-2xl border border-gray-100 bg-white px-2 py-1.5 text-xs font-medium text-[#1E1E24] focus:border-[#FFB703] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="" disabled>
                    {categorias?.length
                      ? "Seleccionar..."
                      : arbolCategorias.length > 0
                        ? "Sin subcategorías"
                        : "Sin categorías"}
                  </option>

                  {categorias?.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>

                {errores.categoria_id && (
                  <span className="block px-2 text-[10px] text-red-500">{errores.categoria_id}</span>
                )}
              </div>

              {/* Ingredientes + switch "Final" */}
              <div className="flex flex-col gap-0.5">
                <div className="flex items-stretch gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMostrarImagenes(false);
                      setMostrarIngredientes((prev) => !prev);
                    }}
                    disabled={formularioProducto.es_final}
                    aria-expanded={mostrarIngredientes}
                    aria-controls="panel-ingredientes"
                    className={`flex flex-1 items-center justify-between rounded-xl border bg-[#FAFAFA] p-2.5 text-left text-xs font-semibold text-[#1E1E24] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      errores.ingredientes ? "border-red-300" : "border-gray-100 enabled:hover:border-[#FFB703]"
                    }`}
                  >
                    <span>
                      Ingredientes
                      {productoIngredientes.length > 0 && (
                        <span className="ml-1 font-normal text-gray-400">({productoIngredientes.length})</span>
                      )}
                    </span>
                    <BsChevronDown
                      className={`transition-transform duration-300 ${
                        mostrarIngredientes ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </button>
 
                  <div
                    className="flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-100 bg-[#FAFAFA] px-2.5"
                    title="Producto final: no lleva ingredientes"
                  >
                    <span id="label-es-final" className="text-[11px] font-semibold text-gray-500">
                      Final
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={formularioProducto.es_final}
                      aria-labelledby="label-es-final"
                      onClick={alternarEsFinal}
                      className={`relative h-4 w-8 shrink-0 rounded-full transition-colors duration-200 ${
                        formularioProducto.es_final ? "bg-[#FFB703]" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          formularioProducto.es_final ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {errores.ingredientes && (
                  <span className="px-2 text-[10px] text-red-500">{errores.ingredientes}</span>
                )}
              </div>

              {/* Imágenes */}
              <button
                type="button"
                onClick={() => {
                  setMostrarIngredientes(false);
                  setMostrarImagenes((prev) => !prev);
                }}
                aria-expanded={mostrarImagenes}
                aria-controls="panel-imagenes"
                className="flex w-full items-center justify-between rounded-xl border border-gray-100 bg-[#FAFAFA] p-2.5 text-left text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703]"
              >
                <span>
                  Imágenes
                  {totalImagenes > 0 && (
                    <span className="ml-1 font-normal text-gray-400">({totalImagenes}/{MAX_IMAGENES})</span>
                  )}
                </span>
                <BsChevronDown
                  className={`transition-transform duration-300 ${
                    mostrarImagenes ? "-rotate-90" : "rotate-0"
                  }`}
                />
              </button>

              {/* Botones del formulario */}
              <div className="mt-auto flex justify-end gap-2 pt-1 pb-2">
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
          </div>

          {/* ================= PANEL IMÁGENES ================= */}
          <div
            ref={panelImagenesRef}
            id="panel-imagenes"
            aria-hidden={!mostrarImagenes}
            className={`flex h-auto shrink-0 flex-col overflow-hidden transition-[width,margin] duration-400 ease-in-out ${
              mostrarImagenes ? "ml-3 w-80" : "ml-0 w-0"
            }`}
          >
            <div className="flex h-full w-80 shrink-0 flex-col gap-2 rounded-2xl border border-gray-100 bg-[#FAFAFA] p-2">
              <div className="flex items-center justify-center border-b-2 border-b-gray-200 p-1">
                <span className="text-sm">Imágenes</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {/* Miniaturas */}
                {imagenes.map((img, index) => (
                  <div
                    key={img.key}
                    className="relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-white"
                  >
                    <img src={img.url} alt={`Imagen ${index + 1}`} className="h-full w-full object-cover" />

                    <button
                      type="button"
                      onClick={() =>
                        img.tipo === "cloudinary"
                          ? quitarImagenSubida(img.public_id)
                          : quitarArchivoLocal(img.indice)
                      }
                      aria-label={`Eliminar imagen ${index + 1}`}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-[#E63946]"
                    >
                      <BsX className="text-base" />
                    </button>
                  </div>
                ))}

                {/* Botón agregar imagen (de a una) */}
                {totalImagenes < MAX_IMAGENES && (
                  <label
                    title="Agregar imagen"
                    className="flex aspect-square cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white text-gray-400 transition-colors hover:border-[#FFB703] hover:bg-gray-50 hover:text-[#E63946] focus-within:border-[#FFB703] focus-within:text-[#E63946]"
                  >
                    <BsPlus className="text-4xl" />
                    <input
                      type="file"
                      accept="image/*"
                      aria-label="Agregar imagen"
                      className="sr-only"
                      onChange={agregarImagen}
                    />
                  </label>
                )}
              </div>

              <span className="mt-auto text-center text-[10px] text-gray-400">
                {totalImagenes}/{MAX_IMAGENES} imágenes
              </span>
            </div>
          </div>

          {/* ================= PANEL INGREDIENTES ================= */}
          <div
            ref={panelIngredientesRef}
            id="panel-ingredientes"
            aria-hidden={!mostrarIngredientes}
            className={`flex h-auto shrink-0 flex-col overflow-hidden transition-[width,margin] duration-400 ease-in-out ${
              mostrarIngredientes ? "ml-3 w-80" : "ml-0 w-0"
            }`}
          >
            <div className="flex h-full min-h-0 w-80 shrink-0 flex-col gap-2 rounded-2xl border border-gray-100 bg-[#FAFAFA] p-2">

              {/* Encabezado */}
              <div className="flex shrink-0 items-center justify-center border-b-2 border-b-gray-200 p-1">
                <span className="text-sm">Ingredientes</span>
              </div>

              {/* Buscador */}
              <div ref={buscadorRef} className="relative w-full shrink-0">
                <div className="flex items-center rounded-full border border-gray-200 bg-white px-3 focus-within:border-[#FFB703]">
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={abierto}
                    aria-controls="lista-ingredientes"
                    aria-autocomplete="list"
                    value={filtrosIngredientes.busqueda}
                    placeholder="Buscar ingrediente..."
                    onChange={(e) => {
                      setFiltrosIngredientes({ busqueda: e.target.value });
                      setAbierto(true);
                    }}
                    onFocus={() => setAbierto(true)}
                    className="w-full bg-transparent py-2 text-xs outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setAbierto((prev) => !prev)}
                    aria-label={abierto ? "Cerrar lista" : "Abrir lista"}
                    className="text-gray-400"
                  >
                    <BsChevronDown
                      className={`transition-transform duration-200 ${abierto ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {/* Opciones */}
                {abierto && ingredientes && (
                  <div
                    id="lista-ingredientes"
                    className="absolute top-full z-50 mt-1 max-h-40 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-lg"
                  >
                    {ingredientesDisponibles.length > 0 ? (
                      ingredientesDisponibles.map((opcion) => (
                        <button
                          key={opcion.id}
                          type="button"
                          onClick={() => agregarIngrediente(opcion)}
                          className="w-full rounded-lg px-3 py-2 text-left text-xs text-[#1E1E24] hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                        >
                          {opcion.nombre}
                        </button>
                      ))
                    ) : (
                      <span className="block px-3 py-2 text-center text-[11px] text-gray-400">
                        {filtrosIngredientes.busqueda
                          ? "Sin resultados para la búsqueda"
                          : "No hay más ingredientes disponibles"}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Listado de ingredientes */}
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {productoIngredientes.length === 0 ? (
                  <span className="block py-4 text-center text-[11px] text-gray-400">
                    Todavía no agregaste ingredientes
                  </span>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {productoIngredientes.map((ingr) => {
                      const cantidadInvalida = !!errores.ingredientes && !(Number(ingr.cantidad) > 0);

                      return (
                        <li
                          key={ingr.ingrediente.id}
                          className="flex flex-col gap-1 rounded-2xl border border-gray-100 bg-white p-2"
                        >
                          {/* Nombre y eliminar */}
                          <div className="flex items-center justify-between gap-2 px-1.5">
                            <span className="min-w-0 truncate text-xs font-semibold text-[#1E1E24]">
                              {ingr.ingrediente.nombre}
                            </span>

                            <button
                              type="button"
                              onClick={() => quitarIngrediente(ingr.ingrediente.id)}
                              title="Eliminar ingrediente"
                              aria-label={`Eliminar ${ingr.ingrediente.nombre}`}
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-red-50 hover:text-[#E63946]"
                            >
                              <BsX className="text-base" />
                            </button>
                          </div>

                          {/* Configuración */}
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-1 px-1">
                              <span className="w-20 text-[10px] text-gray-400">Cantidad</span>
                              <span className="min-w-0 flex-1 text-[10px] text-gray-400">Unidad</span>
                              <span className="w-10 text-center text-[10px] text-gray-400">Removible</span>
                            </div>

                            <div className="flex items-center gap-2">
                              {/* Cantidad (string mientras se edita, se convierte al enviar) */}
                              <input
                                type="number"
                                min={0}
                                step="any"
                                value={ingr.cantidad}
                                onChange={(e) =>
                                  actualizarIngrediente(ingr.ingrediente.id, { cantidad: e.target.value })
                                }
                                placeholder="0"
                                aria-label={`Cantidad de ${ingr.ingrediente.nombre}`}
                                aria-invalid={cantidadInvalida}
                                className={`w-20 min-w-0 rounded-xl border px-2 py-1 text-[11px] outline-none ${
                                  cantidadInvalida
                                    ? "border-red-300 focus:border-red-400"
                                    : "border-gray-200 focus:border-[#FFB703]"
                                }`}
                              />

                              {/* Unidad de medida */}
                              <select
                                value={ingr.unidad_medida_id ?? ""}
                                onChange={(e) =>
                                  actualizarIngrediente(ingr.ingrediente.id, {
                                    unidad_medida_id: Number(e.target.value),
                                  })
                                }
                                aria-label={`Unidad de ${ingr.ingrediente.nombre}`}
                                className="min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-2 py-1 text-[11px] outline-none focus:border-[#FFB703]"
                              >
                                {unidadesMedida
                                  ?.filter((unidad) => unidad.tipo === ingr.ingrediente.unidad_medida.tipo)
                                  .map((unidad) => (
                                    <option key={unidad.id} value={unidad.id}>
                                      {unidad.nombre}
                                    </option>
                                  ))}
                              </select>

                              {/* Removible */}
                              <button
                                type="button"
                                role="switch"
                                aria-checked={ingr.es_removible}
                                aria-label={`${ingr.ingrediente.nombre} removible`}
                                onClick={() =>
                                  actualizarIngrediente(ingr.ingrediente.id, {
                                    es_removible: !ingr.es_removible,
                                  })
                                }
                                className={`relative h-4 w-8 shrink-0 rounded-full transition-colors duration-200 ${
                                  ingr.es_removible ? "bg-[#FFB703]" : "bg-gray-300"
                                }`}
                                title="Ingrediente removible"
                              >
                                <span
                                  className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                    ingr.es_removible ? "translate-x-4" : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ================= CAPA DE CARGA ================= */}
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

/* ========================================================================== */
/*                    CAMPO CON PLACEHOLDER QUE SUBE AL BORDE                 */
/* ========================================================================== */

interface CampoFlotanteProps {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  error?: string;
  tipo?: "text" | "number";
  step?: string;
  min?: number;
  multilinea?: boolean;
  className?: string;
  claseInput?: string;
  sinMensaje?: boolean;
}

function CampoFlotante({
  id,
  label,
  value,
  onChange,
  error,
  tipo = "text",
  step,
  min,
  multilinea = false,
  className = "",
  claseInput = "rounded-full py-1.5",
  sinMensaje = false,
}: CampoFlotanteProps) {
  const idError = `${id}-error`;

  const claseCampo = `peer w-full border bg-[#FAFAFA] px-3 text-xs font-medium text-[#1E1E24] transition-colors focus:outline-none ${
    error ? "border-red-300 focus:border-red-400" : "border-gray-100 focus:border-[#FFB703]"
  }`;

  // Por defecto el label está arriba (sobre el borde); cuando el campo está vacío
  // y sin foco baja al centro como si fuera un placeholder.
  const claseLabel = [
    "pointer-events-none absolute left-2.5 -translate-y-1/2 rounded px-1 transition-all duration-150",
    "top-0 bg-white text-[10px]",
    multilinea ? "peer-placeholder-shown:top-4" : "peer-placeholder-shown:top-1/2",
    "peer-placeholder-shown:bg-transparent peer-placeholder-shown:text-xs",
    "peer-focus:top-0 peer-focus:bg-white peer-focus:text-[10px]",
    error ? "text-red-400" : "text-gray-400 peer-focus:text-[#FFB703]",
  ].join(" ");

  const propsComunes = {
    id,
    value,
    placeholder: " ", // necesario para :placeholder-shown
    "aria-invalid": !!error,
    "aria-describedby": error ? idError : undefined,
  };

  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <div className="relative">
        {multilinea ? (
          <textarea
            {...propsComunes}
            rows={3}
            onChange={(e) => onChange(e.target.value)}
            className={`${claseCampo} resize-none rounded-2xl py-2 leading-normal`}
          />
        ) : (
          <input
            {...propsComunes}
            type={tipo}
            step={step}
            min={min}
            onChange={(e) => onChange(e.target.value)}
            className={`${claseCampo} ${claseInput}`}
          />
        )}
        <label htmlFor={id} className={claseLabel}>
          {label}
        </label>
      </div>

      {error && !sinMensaje && (
        <span id={idError} className="px-3 text-[10px] text-red-500">
          {error}
        </span>
      )}
    </div>
  );
}