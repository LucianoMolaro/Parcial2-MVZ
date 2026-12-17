import { BsGeoAlt, BsInfo, BsInfoCircle, BsPencil, BsPlus, BsStarFill, BsTrash } from 'react-icons/bs';
import { useDirecciones, useEliminarDireccion } from '../../hooks/useDirecciones';
import FormularioDireccion from '../../components/FormularioDireccion';
import { Fragment, useState } from 'react';
import { DireccionEntregaRead } from '../../models/DireccionEntrega';

export default function PaginaDirecciones() {

  const { direcciones } = useDirecciones()
  const [direccionEditar, setDireccionEditar ] = useState<DireccionEntregaRead | null>(null)
  const [formularioOpen, setFormularioOpen ]= useState(false)
  const {mutateAsync: eliminar} = useEliminarDireccion()
  const cerrarFormulario = ()=>{
    setDireccionEditar(null)
    setFormularioOpen(false)
  }
  

  return (
    <Fragment>
      <div className="min-h-screen">
        <div className='mx-auto w-3/5 justify-center flex-col'>
          <div className="w-full mx-auto my-6 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-extrabold text-[#1E1E24] tracking-tight sm:text-2xl">
                Mis <span className="text-[#E63946]">Direcciones</span>
              </h1>
            </div>
            <button onClick={()=> setFormularioOpen(true)} className="bg-[#1E1E24] flex items-center hover:bg-[#E63946] text-white text-xs font-bold px-3 py-2 rounded-full transition-colors cursor-pointer">
              <span>Agregar</span>
              <BsPlus className='w-5 h-5'></BsPlus>
            </button>
          </div>

          <div className="w-full flex flex-col gap-2 justify-center p-1">
            {direcciones ? direcciones.map((dir) => (
              <article
                key={dir.id}
                className="bg-white rounded-full w-2/3 mx-auto border border-gray-100/70 p-2 shadow-xs flex flex-row items-center gap-2 transition-all duration-300 hover:shadow-md"
              >
                {dir.es_principal ? (
                  <BsStarFill className="aspect-square text-yellow-400 w-1/12"/>
                ):(
                  <BsGeoAlt className="aspect-square w-1/12"/>
                )}
                <div className='w-full flex flex-col'>
                  <span className='text-sm text-gray-500'>{dir.alias}</span>
                  <span className='text-base'>{dir.calle} {dir.altura}</span>
                </div>
                <div className='flex items-center'>
                  <button className='hover:bg-gray-200 rounded-full w-8 h-8 flex justify-center items-center transition-colors'>
                    <BsInfo className='text-xl'/>
                  </button>
                  <button className='hover:bg-gray-200 rounded-full w-8 h-8 flex justify-center items-center transition-colors' onClick={()=>{setDireccionEditar(dir), setFormularioOpen(true)}}>
                    <BsPencil />
                  </button>
                  <button className='hover:bg-red-500 hover:text-white rounded-full w-8 h-8 flex justify-center items-center transition-colors' onClick={()=>eliminar(dir.id)}>
                    <BsTrash />
                  </button>
                </div>
              </article>
            )):(
              <div className="bg-white rounded-xl border border-gray-100/60 p-8 text-center text-xs font-medium text-gray-400">
                No tenés direcciones guardadas.
              </div>
            )}
          </div>
        </div>
      </div>
      <FormularioDireccion isOpen={formularioOpen} onClose={cerrarFormulario} DireccionEditar={direccionEditar}/>
    </Fragment>
  );
}
