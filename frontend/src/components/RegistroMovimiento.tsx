import { useEffect, useState } from "react"
import { IngredienteRead } from "../models/Ingrediente"
import { MovimientoIngredienteCreate, MovimientoProductoCreate, TipoMovimiento } from "../models/MovimientoStock"
import { ProductoRead } from "../models/Producto"
import CampoFlotante from "./CampoFlotante"
import CampoSelectFlotante from "./CampoSelectFlotante"
import { UnidadesMedidaFiltros } from "../models/UnidadMedida"
import { useUnidadesMedida } from "../hooks/useUnidadesMedida"
import { useMovimientoStockIngrdiente, useMovimientoStockProducto } from "../hooks/useMovimientoStock"

interface ModalRegistroProps{
  isOpen: boolean
  onClose: () => void
  tipo?: TipoMovimiento
  producto?: ProductoRead
  ingrediente?: IngredienteRead 
}

export default function RegistroMovimiento({isOpen, onClose, tipo, producto, ingrediente}: ModalRegistroProps){

  const [cantidad, setCantidad] = useState("")
  const [unidadSeleccionada, setUnidadSeleccionada] = useState("")
  const [filtroUnidades, setFiltroUnidades] = useState<UnidadesMedidaFiltros>({})
  const { unidadesMedida } = useUnidadesMedida(filtroUnidades)
  const { registrarIngrediente } = useMovimientoStockIngrdiente()
  const { registrarProducto } = useMovimientoStockProducto()

  useEffect(() => {
    if (!isOpen) return

    if (ingrediente) {
      setFiltroUnidades({ tipo: ingrediente.unidad_medida.tipo })
      setUnidadSeleccionada("")
    }
    else if (producto) {
      setFiltroUnidades({tipo: "Unidad"})
      setUnidadSeleccionada("3")
    }

  }, [isOpen, ingrediente, producto])

  const handleCerrar = ()=>{
    setCantidad("")
    setUnidadSeleccionada("")
    setFiltroUnidades({})
    onClose()
  }

  const registrarMovimientoIngrediente = async()=>{
    let generado: MovimientoIngredienteCreate = {
      cantidad: Number(cantidad),
      ingrediente_id: ingrediente!.id,
      tipo: tipo!,
      unidad_medida_id: Number(unidadSeleccionada)
    }

    return await registrarIngrediente.mutateAsync(generado)
  }

  const registrarMovimientoProducto = async()=>{
    let generado: MovimientoProductoCreate = {
      producto_id: producto!.id,
      tipo: tipo!,
      cantidad: Number(cantidad)
    }

    return await registrarProducto.mutateAsync(generado)
  }

  const handleRegistrar = async()=>{
    if (ingrediente) {
      await registrarMovimientoIngrediente()
    }
    else if (producto) {
      await registrarMovimientoProducto()
    }
    onClose()
  }

  if(!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />

      <div className="relative bg-white rounded-3xl p-4 w-2/5 m-2">
        <div className="flex items-start justify-between border-b border-gray-50 pb-2 mb-2">
          <h2 className="text-lg font-black tracking-tight text-[#1E1E24]">
            <span className="text-[#E63946]">{tipo}</span>
          </h2>
        </div>

        {ingrediente && (
          <div className="flex items-center w-full gap-2 my-2">
            <div className="w-2/5">
              <h2 className="text-base font-black tracking-tight text-[#1E1E24]">{ingrediente.nombre}</h2>
            </div>
            <div className="flex w-3/5 gap-2">
              <CampoFlotante 
              id="Cantidad" 
              label="Cantidad" 
              value={cantidad} 
              onChange={(valor)=>setCantidad(valor)} 
              tipo="number"
              className="flex w-1/2"
              />
              <CampoSelectFlotante 
              id="unidad-medida"
              label="Medicion"
              value={unidadSeleccionada}
              onChange={(valor) => setUnidadSeleccionada(valor)}
              opciones={unidadesMedida?.map((u) => ({texto: u.nombre, valor:u.id})) ?? []}
              className="flex w-1/2"
              />
            </div>
          </div>
        )}
        {producto && (
          <div className="flex items-center w-full gap-2 my-2">
            <div className="w-2/5">
              <h2 className="text-base font-black tracking-tight text-[#1E1E24]">{producto.nombre}</h2>
            </div>
            <div className="flex w-3/5 gap-2">
              <CampoFlotante 
              id="Cantidad" 
              label="Cantidad" 
              value={cantidad} 
              onChange={(valor)=>setCantidad(valor)} 
              tipo="number"
              className="flex w-1/2"
              />
              <CampoSelectFlotante 
              id="unidad-medida"
              label="Medicion"
              value={unidadSeleccionada}
              onChange={(valor) => setUnidadSeleccionada(valor)}
              opciones={unidadesMedida?.map((u) => ({texto: u.nombre, valor:u.id})) ?? []}
              className="flex w-1/2"
              />
            </div>
          </div>
        )}
          <div className="flex w-full gap-2">
            <button
              type="button"
              onClick={handleCerrar}
              disabled={false}
              className="rounded-full border border-gray-200 px-4 py-1 text-sm font-semibold disabled:opacity-50 w-1/2 hover:bg-gray-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={false}
              className="rounded-full bg-[#E63946] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#e64e5b] disabled:opacity-50 w-1/2"
              onClick={handleRegistrar}
            >
              {false ? "Guardando..." : "Guardar"}
            </button>
          </div>
      </div>
    </div>
  )
}