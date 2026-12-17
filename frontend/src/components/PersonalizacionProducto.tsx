import React, { Fragment, useEffect, useState } from "react"
import { ProductoRead } from "../models/Producto"
import { useProductoIngredientes } from "../hooks/useProductos"
import { useCarrito } from "../context/CarritoContext"
import { DetallePedidoCreate, DetallePedidoRead } from "../models/DetallePedido"
import { IngredienteRead } from "../models/Ingrediente"
import { BsCart3, BsDash, BsImage, BsPlus } from "react-icons/bs"

interface props {
    isOpen: boolean
    onClose: () => void
    producto: ProductoRead | null
}

export default function PersonalizarProducto({ isOpen, onClose, producto }: props) {
    const { agregar } = useCarrito()
    const [productoID, setProductoID] = useState<number | null>(null)
    useEffect(() => {
        if (!isOpen || !producto) return
        setProductoID(producto.id)
    }, [isOpen, producto])

    const { producto_ingredientes } = useProductoIngredientes(productoID)
    const [removidos, setRemovidos] = useState<IngredienteRead[]>([])
    const [cantidad, setCantidad] = useState(1)
    const CANTIDAD_MAXIMA = 99

    const handleRemover = (ingrediente: IngredienteRead, isChecked: boolean) => {
        setRemovidos(prev =>
            isChecked
                ? [...prev, ingrediente]
                : prev.filter(i => i.id !== ingrediente.id)
        )
    }

    const handleAgregar = () => {
        let detalle_nuevo: DetallePedidoRead = {
            producto: producto!,
            cantidad: cantidad,
            removidos: removidos,
            precio: cantidad * producto!.precio
        }
        agregar(detalle_nuevo)
        handleCerrar()
    }

    const handleCerrar = () => {
        setRemovidos([])
        setCantidad(1)
        onClose()
    }

    if (!isOpen) return null
    if (!producto) return null;
    const imagen = producto.imagenes?.[0]?.url;

    return (

        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-personalizar"
                className="relative flex max-h-[80vh] w-11/12 flex-col gap-3 rounded-3xl border border-gray-100 bg-white p-4 shadow-xl sm:w-3/5 lg:w-2/5 xl:w-1/3"
            >
                {/* Producto */}
                <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-gray-100 bg-[#FAFAFA] p-2">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
                    {imagen ? (
                    <img src={imagen} alt={producto.nombre} className="h-full w-full object-cover" />
                    ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl text-gray-300">
                        <BsImage />
                    </div>
                    )}
                </div>

                {/* flex-1: ocupa el espacio del medio y empuja el contador a la derecha */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <h2 id="titulo-personalizar" className="truncate text-sm font-black tracking-tight text-[#1E1E24]">
                    {producto.nombre}
                    </h2>
                    <span className="text-xs font-semibold text-[#E63946]">
                    ${Number((producto.precio * cantidad)).toFixed(2)}
                    {cantidad > 1 && (
                        <span className="ml-1 font-normal text-gray-400">(${producto.precio} c/u)</span>
                    )}
                    </span>
                </div>

                {/* Contador */}
                <div className="flex shrink-0 items-center rounded-full border border-gray-200 bg-white p-0.5">
                    <button
                    type="button"
                    onClick={() => setCantidad((prev) => Math.max(1, prev - 1))}
                    disabled={cantidad <= 1}
                    aria-label="Restar uno"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#1E1E24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                    <BsDash />
                    </button>

                    <span
                    aria-live="polite"
                    aria-label={`Cantidad: ${cantidad}`}
                    className="w-6 text-center text-xs font-bold tabular-nums text-[#1E1E24]"
                    >
                    {cantidad}
                    </span>

                    <button
                    type="button"
                    onClick={() => setCantidad((prev) => Math.min(CANTIDAD_MAXIMA, prev + 1))}
                    disabled={cantidad >= CANTIDAD_MAXIMA}
                    aria-label="Sumar uno"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#1E1E24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                    >
                    <BsPlus />
                    </button>
                </div>
                </div>

                {/* Encabezado de la lista */}
                <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-2 pb-1.5">
                    <span className="text-xs font-semibold text-gray-500">Ingredientes</span>
                    <span className="text-xs font-semibold text-gray-500">Quitar</span>
                </div>

                {/* Ingredientes */}
                <div className="min-h-0 flex-1 overflow-y-auto scrollbar-hide">
                    {producto_ingredientes && producto_ingredientes.length > 0 ? (
                        <ul className="flex flex-col gap-1">
                            {producto_ingredientes.map((pi) => {
                                const removido = removidos.some((i) => i.id === pi.ingrediente.id);

                                return (
                                    <li
                                        key={pi.ingrediente.id}
                                        className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-[#FAFAFA]"
                                    >
                                        <span
                                            className={`min-w-0 truncate text-sm font-medium transition-colors ${removido ? "text-gray-400 line-through" : "text-[#1E1E24]"
                                                }`}
                                        >
                                            {pi.ingrediente.nombre}
                                        </span>

                                        <label
                                            title={pi.es_removible ? `Quitar ${pi.ingrediente.nombre}` : "Este ingrediente no se puede quitar"}
                                            className={`relative inline-flex shrink-0 items-center ${pi.es_removible ? "cursor-pointer" : "cursor-not-allowed opacity-40"
                                                }`}
                                        >
                                            <input
                                                type="checkbox"
                                                className="peer sr-only"
                                                aria-label={`Quitar ${pi.ingrediente.nombre}`}
                                                disabled={!pi.es_removible}
                                                checked={removido}
                                                onChange={(e) => handleRemover(pi.ingrediente, e.target.checked)}
                                            />
                                            <span
                                                aria-hidden="true"
                                                className="relative h-4 w-8 rounded-full bg-gray-300 transition-colors duration-200 peer-checked:bg-[#FFB703] peer-focus-visible:ring-2 peer-focus-visible:ring-[#FFB703] peer-focus-visible:ring-offset-2 after:absolute after:left-0.5 after:top-0.5 after:h-3 after:w-3 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-200 after:content-[''] peer-checked:after:translate-x-4"
                                            />
                                        </label>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <span className="flex h-full items-center justify-center px-4 text-center text-xs text-gray-400">
                            Este producto no tiene ingredientes para personalizar
                        </span>
                    )}
                </div>

                {/* Botones */}
                <div className="flex shrink-0 gap-2 pt-1">
                    <button
                        type="button"
                        onClick={handleCerrar}
                        className="flex-1 rounded-full border border-gray-200 px-4 py-2 text-xs font-semibold text-[#1E1E24] transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={handleAgregar}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#E63946] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E63946]/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
                    >
                        <BsCart3 className="text-sm" />
                        Agregar
                    </button>
                </div>
            </div>
        </div>

    )
}