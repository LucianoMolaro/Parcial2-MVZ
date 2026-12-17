import React, { useEffect, useMemo, useState } from 'react';
import { IngredienteCreate, IngredienteFiltros, IngredienteRead, IngredienteUpdate } from '../models/Ingrediente';
import { BsXLg } from 'react-icons/bs';
import { useFeedback } from '../context/FeedbackContext';
import { useUnidadesMedida } from '../hooks/useUnidadesMedida';
import { useIgredienteMutations, useIngredientes } from '../hooks/useIngredientes';
import CampoFlotante from './CampoFlotante';
import CampoSelectFlotante, { OpcionSelect } from './CampoSelectFlotante';
import { UnidadesMedidaFiltros } from '../models/UnidadMedida';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  ingredienteEditar: IngredienteRead | null;
}

const FORMULARIO_VACIO = {
  nombre: "",
  precio: "",
  cantidad_presentacion: "",
  unidad_medida_id: "",
  es_alergeno: false,
  stock_cantidad: ""
}

type CampoError = "nombre" | "precio" | "cantidad_presentacion" | "unidad_medida_id" | "stock_cantidad";
type FormularioType = typeof FORMULARIO_VACIO
type Errores = Partial<Record<CampoError, string>>;

export default function FormularioIngrediente({ isOpen, onClose, ingredienteEditar }: ModalProps) {

  const [formulario, setFormulario] = useState<FormularioType>(FORMULARIO_VACIO);
  const [original, setOriginal] = useState<IngredienteRead | null>(null)
  const { crear, editar } = useIgredienteMutations()
  const [errores, setErrores] = useState<Errores>({})
  const [filtros, setFiltros] = useState<UnidadesMedidaFiltros>({});
  const [tipo, setTipo] = useState("")
  const { unidadesMedida } = useUnidadesMedida(filtros)
  const [guardando, setGuardando] = useState(false)

  // Tipos únicos a partir de todas las unidades (ej: "peso", "volumen", "unidad")
  const tiposMedida = useMemo(
    () => [...new Set(unidadesMedida?.map((u) => u.tipo) ?? [])],
    [unidadesMedida]
  );

  // Solo las unidades del tipo elegido
  const unidadesDelTipo = useMemo(
    () => unidadesMedida?.filter((u) => u.tipo === tipo) ?? [],
    [unidadesMedida, tipo]
  );

  useEffect(() => {
    if (!isOpen) return;

    if (!ingredienteEditar) return;
    setFormulario({
      nombre: ingredienteEditar.nombre,
      precio: String(ingredienteEditar.precio),
      es_alergeno: ingredienteEditar.es_alergeno,
      cantidad_presentacion: String(ingredienteEditar.cantidad_presentacion),
      stock_cantidad: String(ingredienteEditar.stock_cantidad),
      unidad_medida_id: String(ingredienteEditar.unidad_medida.id)
    })

  }, [isOpen, ingredienteEditar]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const ingrediente: IngredienteCreate = {
      nombre: formulario.nombre,
      precio: Number(formulario.precio),
      cantidad_presentacion: Number(formulario.cantidad_presentacion),
      es_alergeno: formulario.es_alergeno,
      unidad_medida_id: Number(formulario.unidad_medida_id)
    }

    if (ingredienteEditar) await editar.mutateAsync({ ingrediente_id: ingredienteEditar.id, edicion: ingrediente })
    else await crear.mutateAsync(ingrediente)

    handleCerrar()
  }

  const handleCerrar = () => {
    setFormulario(FORMULARIO_VACIO)
    setErrores({})
    setFiltros({})
    setOriginal(null)
    onClose()
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />

      <div className="relative bg-white rounded-3xl p-6 w-1/3 m-2">
        <div className="flex items-start justify-between border-b border-gray-50 pb-2 mb-2">
          <h2 className="text-lg font-black tracking-tight text-[#1E1E24]">
            {ingredienteEditar ? "Editar" : "Nuevo"}{" "}
            <span className="text-[#E63946]">Ingrediente</span>
          </h2>
        </div>
        <form className="flex flex-1 flex-col gap-3" onSubmit={handleSubmit}>
          <div className="flex w-full justify-between gap-2">
            <CampoFlotante
              id="ingrediente-nombre"
              label="Nombre"
              value={formulario.nombre}
              onChange={(valor) => { setFormulario({ ...formulario, nombre: valor }) }}
              className="w-3/4"
            />
            <div
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-gray-100 bg-[#FAFAFA] px-2.5"
              title="Producto final: no lleva ingredientes, se carga el stock a mano"
            >
              <span id="label-es-principal" className="text-xs font-semibold text-gray-500">
                alergeno
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={formulario.es_alergeno}
                aria-labelledby="label-es-final"
                onClick={() => setFormulario({ ...formulario, es_alergeno: !formulario.es_alergeno })}
                className={`relative h-4 w-8 shrink-0 rounded-full transition-colors duration-200 ${formulario.es_alergeno ? "bg-[#FFB703]" : "bg-gray-300"
                  }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${formulario.es_alergeno ? "translate-x-4" : "translate-x-0"
                    }`}
                />
              </button>
            </div>
          </div>
          <div className="flex w-full justify-between gap-2">
            <CampoFlotante
              id="ingrediente-unidad-venta"
              label="Unidad de venta"
              value={formulario.cantidad_presentacion}
              onChange={(valor) => { setFormulario({ ...formulario, cantidad_presentacion: valor }) }}
              className='w-2/3'
            />
            <CampoFlotante
              id="ingrediente-precio"
              label="Precio total"
              value={formulario.precio}
              onChange={(valor) => { setFormulario({ ...formulario, precio: valor }) }}
              className="w-1/3"
            />
          </div>
          <div className="flex w-full justify-between gap-2">
            <CampoSelectFlotante
              id="unidad-tipo"
              label="Tipo de medida"
              value={tipo}
              onChange={(valor) => {
                setTipo(valor);
                setFormulario({ ...formulario, unidad_medida_id: "" });
              }}
              className="w-3/4"
              opciones={tiposMedida.map((t) => ({ valor: t, texto: t }))}
            />

            <CampoSelectFlotante
              id="unidad-medida"
              label="Unidad"
              value={formulario.unidad_medida_id}
              onChange={(valor) =>
                setFormulario({...formulario, unidad_medida_id: valor})
              }
              disabled={!tipo}
              className="w-1/4"
              opciones={unidadesDelTipo.map((u) => ({ valor: u.id, texto: u.nombre }))}
            />
          </div>
          <div className="flex w-full gap-2">
            <button
              type="button"
              onClick={handleCerrar}
              disabled={guardando}
              className="rounded-full border border-gray-200 px-4 py-1 text-sm font-semibold disabled:opacity-50 w-1/2 hover:bg-gray-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="rounded-full bg-[#E63946] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#e64e5b] disabled:opacity-50 w-1/2"
            >
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}