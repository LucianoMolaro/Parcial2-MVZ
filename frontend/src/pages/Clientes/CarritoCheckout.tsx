import { useEffect, useState } from 'react';
import { useCarrito } from '../../context/CarritoContext';
import { ProductoRead } from '../../models/Producto';
import { useDirecciones } from '../../hooks/useDirecciones';
import { useFormaPago } from '../../hooks/useFormaPago';
import { usePedidosEnviar } from '../../hooks/usePedidos';
import { PedidoCreate } from '../../models/Pedido';
import { DetallePedidoCreate } from '../../models/DetallePedido';
import { useWebSocket } from '../../context/WebSocketContext';
import CampoFlotante from '../../components/CampoFlotante';
import CampoSelectFlotante, { OpcionSelect } from '../../components/CampoSelectFlotante';

export default function PaginaCarrito() {
  const { state, incrementar, decrementar, eliminar, quitarIngrediente, restaurarIngrediente, resetear } = useCarrito();
  const [sinStock, setSinStock] = useState<Set<number>>(new Set());
  const { send, lastEvent } = useWebSocket()
  const { direcciones } = useDirecciones();
  const { formasPago } = useFormaPago();
  const { mutateAsync: enviar } = usePedidosEnviar()
  const [datosEnvio, setDatosEnvio ] = useState({
    direccion_id: "",
    forma_pago: "",
    descuento_codigo: ""
  }) 
  const [cargando, setCargando] = useState(false);
  const [pagar, setPagar] = useState(true)
  const direccionesOptions: OpcionSelect[] = [
    { valor: 'retiro', texto: 'Retiro en el local' },
    ...(direcciones ?? []).map((dir) => ({
      valor: String(dir.id), 
      texto: `${dir.alias} - ${dir.calle} ${dir.altura}`,     
    })),
  ];
  const formaspagoOptions: OpcionSelect[] = [
    ...(formasPago ?? []).filter((fp)=> fp.habilitado).map((fp) => ({valor: fp.codigo, texto: fp.codigo}))
  ]

  

  useEffect(() => {
    setPagar(!(itemsCarrito.every(item => item.producto.stock_cantidad > 0)));
  }, [ state.items]);

  useEffect(() => {
    if (datosEnvio.direccion_id === 'retiro') setDatosEnvio({...datosEnvio, forma_pago: "EFECTIVO"});
  }, [datosEnvio.direccion_id]);

  const itemsCarrito = state.items;
  const subtotal  = itemsCarrito.reduce((acc, item) => acc + item.precio, 0);
  const [porcentaje, setPorcentaje] = useState<number | null>(null);
  const descuento = porcentaje ? subtotal * porcentaje / 100 : null 
  const costoEnvio = 1500;
  const total = descuento != null ? subtotal - descuento + costoEnvio : subtotal + costoEnvio;

  const validarDescuento = (codigo: string) => {
    send({
        "event_type": "DESCUENTO",
        "data": codigo
    });
  };

  useEffect(() => {
    if (!datosEnvio.descuento_codigo.trim()){
      setPorcentaje(null) 
      return
    };

    const timeout = setTimeout(() => {
        validarDescuento(datosEnvio.descuento_codigo);
        console.log(datosEnvio.descuento_codigo)
    }, 500);

    return () => clearTimeout(timeout);

  }, [datosEnvio.descuento_codigo]);

  useEffect(() => {

    if (lastEvent?.event_type === "DESCUENTO") {
      setPorcentaje(lastEvent.data);
    }

  }, [lastEvent]);

  const detallesProductoEnviar = ():DetallePedidoCreate[] => 
    state.items.map((item): DetallePedidoCreate => ({
      cantidad: item.cantidad,
      precio: item.precio,
      removidos_ids: item.removidos.map((r) => r.id),
      producto_id: item.producto.id 
    }))

  const irAPagar = async () => {
    const pedido: PedidoCreate = {
      direccion_entrega_id: Number(datosEnvio.direccion_id) ?? null,
      forma_pago_codigo: datosEnvio.forma_pago,
      detalles_producto: detallesProductoEnviar(),
      notas:null,
      codigo_descuento: datosEnvio.descuento_codigo.trim() ? datosEnvio.descuento_codigo : null
    }
    console.log("enviado: ", pedido)
    enviar(pedido)
  };

  const botonDeshabilitado = itemsCarrito.length === 0 /*|| itemsCarrito.some(item => sinStock.has(/*item.producto_id)) */ || !datosEnvio.direccion_id || !datosEnvio.forma_pago || cargando;

  return (
    <>
      <div className="min-h-screen bg-[#FAFAFA] py-8 px-4 sm:px-6 lg:px-8">

        <div className="w-4/5 mx-auto lg:flex lg:gap-6 items-start">

          {/* ── LADO IZQUIERDO: LISTADO DE PRODUCTOS ── */}
          <div className="w-full lg:w-2/3 space-y-2 mb-6 lg:mb-0">
            <h1 className="text-xl font-extrabold text-[#1E1E24] tracking-tight mb-2">
              Tu Carrito <span className="text-[#E63946]">({itemsCarrito.length} artículos)</span>
            </h1>

            {itemsCarrito.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100/60 p-8 text-center text-xs font-medium text-gray-400">
                Tu carrito está vacío. ¡Agrega tus antojos favoritos en el menú!
              </div>
            ) : (
              itemsCarrito.map((item, index) => {
                return (
                  <article
                    key={item.producto.id}
                    className="bg-white rounded-2xl p-3 border border-gray-100/60 shadow-xs flex items-center justify-between gap-4"
                  >
                    {/* Imagen y Detalles del Producto */}
                    <div className="flex items-center space-x-3 flex-grow">
                      <div className="w-14 h-14 bg-gradient-to-b from-amber-50/20 to-transparent rounded-lg flex items-center justify-center overflow-hidden border border-gray-50 flex-shrink-0">
                        <img
                          src={item.producto.imagenes[0].url}
                          alt={item.producto.nombre}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <h2 className="text-sm font-extrabold text-[#1E1E24] leading-tight">{item.producto.nombre}</h2>
                          {!item.removidos || item.removidos.length === 0 ? (
                              <span className="text-xs font-bold text-gray-500 block mt-0.5">
                                  Sin personalización
                              </span>
                          ) : (
                              item.removidos.map((p) => (
                                  <span key={p.id} className="text-xs font-bold text-gray-500 block mt-0.5">
                                      Sin {p.nombre}
                                  </span>
                              ))
                          )}
                      </div>
                    </div>

                    {/* Acciones */}
                    <div className="flex items-center space-x-3 flex-shrink-0">

                      {/* Control de cantidad */}
                      <div className="flex items-center bg-gray-50 rounded-md border border-gray-100 overflow-hidden h-7">
                        <button
                          onClick={() => decrementar(index)}
                          className="px-2 text-xs font-bold text-gray-500 hover:bg-gray-200 transition-colors cursor-pointer h-full"
                        >
                          -
                        </button>
                        <span className="px-2 text-xs font-black text-[#1E1E24] select-none min-w-[20px] text-center">
                          {item.cantidad}
                        </span>
                        <button
                          onClick={() => incrementar(index)}
                          disabled={sinStock.has(item.producto.id)}
                          className="px-2 text-xs font-bold text-gray-500 hover:bg-gray-200 transition-colors cursor-pointer h-full disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>

                      {/* Eliminar */}
                      <button
                        onClick={() => eliminar(index)}
                        title="Eliminar del carrito"
                        className="p-1.5 text-gray-400 hover:text-[#E63946] hover:bg-red-50 rounded-md transition-colors border border-transparent hover:border-red-100 cursor-pointer"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* ── LADO DERECHO: RESUMEN DEL PEDIDO ── */}
          <div className="w-full lg:w-1/3">

            <div className="bg-white rounded-2xl border border-gray-100/60 shadow-xs p-4 gap-4 flex flex-col ">
              <h3 className="text-lg font-extrabold text-[#1E1E24] border-b border-gray-50 pb-2">
                Resumen del Pedido
              </h3>

              <div className="gap-2 flex flex-col text-xs font-medium text-gray-500">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-[#1E1E24] font-bold">${subtotal}</span>
                </div>

                {(descuento ?? 0) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Descuento aplicado</span>
                    <span className="font-bold">-${descuento}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Costo de envío</span>
                  <span className="text-[#1E1E24] font-bold">
                    {costoEnvio}
                  </span>
                </div>
              </div>

              {/* Dirección de entrega */}
              <div className="pt-3 border-t border-gray-50">
                <CampoSelectFlotante 
                  id="pedido-direccion" 
                  value={datosEnvio.direccion_id} 
                  label='Direccion de entrega'
                  onChange={(valor) => setDatosEnvio({...datosEnvio, direccion_id: valor})} 
                  opciones={direccionesOptions}
                />
              </div>

              {/* Método de pago */}
              <div className="">
                <CampoSelectFlotante 
                  id="pedido-direccion" 
                  value={datosEnvio.forma_pago} 
                  label='Forma de pago'
                  onChange={(valor) => setDatosEnvio({...datosEnvio, forma_pago: valor})}
                  disabled={datosEnvio.direccion_id == "retiro"} 
                  opciones={formaspagoOptions}
                />
              </div>
              <div className='w-full'>
                <CampoFlotante id="pedido-descuento" label="Codigo descuento" onChange={(valor)=> setDatosEnvio({...datosEnvio, descuento_codigo: valor})} value={datosEnvio.descuento_codigo} />
              </div>

              {/* Total */}
              <div className="flex justify-between items-end pt-3 border-t border-gray-50">
                <span className="text-xs font-bold text-[#1E1E24] uppercase tracking-wider">Total</span>
                <span className="text-xl font-black text-[#1E1E24]">${total}</span>
              </div>

              {itemsCarrito.some(item => sinStock.has(item.producto.id)) && (
                <p className="text-[10px] text-red-500 font-bold text-center">
                  ⚠️ Algunos productos se agotaron
                </p>
              )}
              <button
                onClick={irAPagar}
                disabled={botonDeshabilitado && pagar}
                className="w-full bg-[#E63946] hover:bg-opacity-95 disabled:bg-gray-200 text-white font-extrabold text-xs py-2.5 px-4 rounded-lg tracking-wider uppercase transition-all shadow-xs active:scale-98 focus:outline-none cursor-pointer disabled:cursor-not-allowed text-center"
              >
                {cargando ? 'Procesando...' : 'Ir a Pagar'}
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}