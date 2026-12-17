import { FormEvent, useEffect, useState } from "react";
import { DireccionEntregaCreate, DireccionEntregaRead } from "../models/DireccionEntrega";
import CampoFlotante from "./CampoFlotante";
import { useCrearDireccion, useEditarDireccion } from "../hooks/useDirecciones";
import { useFeedback } from "../context/FeedbackContext";

interface ModalProps{
    isOpen: boolean,
    onClose: ()=> void,
    DireccionEditar: DireccionEntregaRead | null
}

const FORMULARIO_VACIO = {
    alias: "",
    calle: "",
    altura: "",
    ciudad: "",
    provincia: null as string | null,
    codigo_postal: null as string | null,
    es_principal: false,
}

export default function FormularioDireccion ({isOpen, onClose, DireccionEditar}: ModalProps){

    const { modal } = useFeedback()
    const [formulario, setFormulario] = useState<DireccionEntregaCreate>(FORMULARIO_VACIO)
    const [guardando, setGuardando] = useState(false)
    const { mutateAsync: crear} = useCrearDireccion()
    const { mutateAsync: editar} = useEditarDireccion()

    useEffect(()=>{
        if(!isOpen) return  

        if(!DireccionEditar) return

        setFormulario({
            alias: DireccionEditar.alias,
            altura: DireccionEditar.altura,
            calle: DireccionEditar.calle,
            ciudad: DireccionEditar.ciudad,
            codigo_postal: DireccionEditar.codigo_postal,
            es_principal: DireccionEditar.es_principal,
            provincia: DireccionEditar.provincia    
        })
    },[isOpen, DireccionEditar])

    const subirFormulario = async(e: FormEvent<HTMLFormElement>)=>{
        e.preventDefault()
        if(guardando) return
        
        setGuardando(true)

        if(DireccionEditar) await editar({id_direccion: DireccionEditar.id, edicion: formulario})
        else await crear(formulario)

        setGuardando(false)
        handleCerrar()
    }

    const handleCerrar=()=>{
        setFormulario(FORMULARIO_VACIO)
        onClose()
    }

    if(!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" aria-hidden="true" />

            <div className="relative bg-white rounded-3xl p-6 w-2/5 m-2">
                <div className="flex items-start justify-between border-b border-gray-50 pb-2 mb-2">
                    <h2 className="text-lg font-black tracking-tight text-[#1E1E24]">
                        {DireccionEditar ? "Editar" : "Nueva"}{" "}
                        <span className="text-[#E63946]">Direccion</span>
                    </h2>
                </div>
                <form className="flex flex-1 flex-col gap-3" onSubmit={subirFormulario}>
                    <div className="flex w-full justify-between gap 2">
                        <CampoFlotante
                            id="direccion-alias"
                            label="Alias"
                            value={formulario.alias}
                            onChange={(valor)=>{setFormulario({...formulario, alias: valor})}}
                            className="w-3/4"
                        />
                        <div
                            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-100 bg-[#FAFAFA] px-2.5"
                            title="Producto final: no lleva ingredientes, se carga el stock a mano"
                        >
                            <span id="label-es-principal" className="text-xs font-semibold text-gray-500">
                            Principal
                            </span>
                            <button
                            type="button"
                            role="switch"
                            aria-checked={formulario.es_principal}
                            aria-labelledby="label-es-final"
                            onClick={() => setFormulario({...formulario, es_principal: !formulario.es_principal})}
                            className={`relative h-4 w-8 shrink-0 rounded-full transition-colors duration-200 ${
                                formulario.es_principal ? "bg-[#FFB703]" : "bg-gray-300"
                            }`}
                            >
                            <span
                                className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                formulario.es_principal ? "translate-x-4" : "translate-x-0"
                                }`}
                            />
                            </button>
                        </div>
                    </div>
                    <div className="flex w-full justify-between gap-2">
                        <CampoFlotante
                            id="direccion-calle"
                            label="Calle"
                            value={formulario.calle}
                            onChange={(valor)=>{setFormulario({...formulario, calle : valor})}}
                            className="w-2/3"
                        />
                        <CampoFlotante
                            id="direccion-altura"
                            label="Altura"
                            value={formulario.altura}
                            onChange={(valor)=>{setFormulario({...formulario, altura: valor})}}
                            className="w-1/3"
                        />
                    </div>
                    <CampoFlotante
                        id="direccion-codigo-postal"
                        label="Codigo postal"
                        value={formulario.codigo_postal ?? ""}
                        onChange={(valor)=>{setFormulario({...formulario, codigo_postal: valor})}}
                    />
                    <CampoFlotante
                        id="direccion-ciudad"
                        label="Ciudad"
                        value={formulario.ciudad ?? ""}
                        onChange={(valor)=>{setFormulario({...formulario, ciudad: valor})}}
                    />
                    <CampoFlotante
                        id="direccion-provincia"
                        label="Provincia"
                        value={formulario.provincia ?? ""}
                        onChange={(valor)=>{setFormulario({...formulario, provincia: valor})}}
                    />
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
    )
}