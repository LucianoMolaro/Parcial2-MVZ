import { useParams } from "react-router-dom";
import { BsCreditCard, BsGeoAltFill, BsImage, BsShop } from "react-icons/bs";
import { usePedidoID } from "../../hooks/usePedidos";

const formatoPrecio = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const precio = (valor?: string | number | null) => formatoPrecio.format(Number(valor) || 0);

// Temporal, solo para ver cómo queda
const ESTADOS: Record<string, string> = {
  PENDIENTE: "Pendiente de confirmación",
  CONFIRMADO: "Confirmado por el local",
  EN_PREP: "En preparación",
  LISTO: "Listo para retirar",
  EN_CAMINO: "En camino al cliente",
  ENTREGADO: "Entregado al cliente",
  CANCELADO: "Pedido cancelado",
};

export default function PaginaDetallePedidoAdmin() {
  const { id } = useParams<{ id: string }>();
  console.log(id)
  const { pedido } = usePedidoID(Number(id));

  if (!pedido) return <div className="p-8 text-center text-sm text-gray-400">Cargando...</div>;

  const estado = ESTADOS[pedido.estado_codigo] ?? pedido.estado_codigo;
  const direccion = pedido.direccion_entrega;
  const subtotal = Number(pedido.subtotal);
  const envio = Number(pedido.costo_envio);
  const total = Number(pedido.total);
  const descuento = Math.max(0, Math.round((subtotal + envio - total) * 100) / 100);

  const articulos = pedido.detalle_productos.reduce((t, d) => t + d.cantidad, 0);

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">

        {/* --- ENCABEZADO --- */}
        <div className="flex items-end justify-between gap-3 border-b border-gray-100 pb-3">
          <h1 className="text-xl font-black tracking-tight text-[#1E1E24]">
            Pedido <span className="text-[#E63946]">#{pedido.id}</span>
          </h1>
          {estado && (
            <span className="rounded-full bg-[#FFB703]/15 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
              {estado}
            </span>
          )}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-3">

          {/* --- PRODUCTOS --- */}
          <section className="flex flex-col gap-2 lg:col-span-2" aria-label="Productos del pedido">
            <div className="flex items-end justify-between px-1">
              <h2 className="text-sm font-bold text-[#1E1E24]">Productos</h2>
              <span className="text-xs text-gray-400">
                {articulos} {articulos === 1 ? "artículo" : "artículos"}
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              {pedido.detalle_productos.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAFA]">
                    {d.producto.imagenes ? (
                      <img src={d.producto.imagenes[0].url} alt={d.producto.nombre} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xl text-gray-300">
                        <BsImage />
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h3 className="truncate text-sm font-bold text-[#1E1E24]">{d.producto.nombre}</h3>
                    <span className="text-xs tabular-nums text-gray-400">
                      {d.cantidad} × {precio(d.precio)}
                    </span>
                    {d.removidos.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {d.removidos.map((r) => (
                          <span
                            key={r.id}
                            className="rounded-full bg-[#E63946]/10 px-2 py-0.5 text-[10px] font-semibold text-[#E63946]"
                          >
                            Sin {r.nombre}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <span className="shrink-0 text-sm font-black tabular-nums text-[#1E1E24]">
                    {precio(Number(d.precio) * d.cantidad)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* --- RESUMEN --- */}
          <aside className="flex flex-col gap-2 lg:sticky lg:top-16">
            <h2 className="px-1 text-sm font-bold text-[#1E1E24]">Resumen</h2>

            <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-gray-400">Entrega</span>
                {direccion ? (
                  <span className="flex items-start gap-1.5 text-xs text-[#1E1E24]">
                    <BsGeoAltFill className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />
                    {direccion.calle.trim()} {direccion.altura}, {direccion.ciudad}, {direccion.provincia}
                  </span>
                ) : (
                  <span className="flex w-fit items-center gap-1.5 rounded-full bg-[#1E1E24]/5 px-2.5 py-1 text-xs font-semibold text-[#1E1E24]">
                    <BsShop aria-hidden="true" />
                    Retiro en el local
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-gray-400">Forma de pago</span>
                <span className="flex items-center gap-1.5 text-xs text-[#1E1E24]">
                  <BsCreditCard className="text-gray-400" aria-hidden="true" />
                  {pedido.forma_pago_codigo}
                </span>
              </div>

              {pedido.notas && (
                <p className="rounded-xl border border-[#FFB703]/30 bg-[#FFB703]/10 px-3 py-2 text-xs text-amber-800">
                  <span className="font-semibold">Nota:</span> {pedido.notas}
                </p>
              )}

              <dl className="flex flex-col gap-1.5 border-t border-gray-100 pt-3 text-xs">
                <div className="flex justify-between text-gray-500">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums text-[#1E1E24]">{precio(subtotal)}</dd>
                </div>
                <div className="flex justify-between text-gray-500">
                  <dt>Envío</dt>
                  <dd className="tabular-nums text-[#1E1E24]">{precio(envio)}</dd>
                </div>
                {descuento > 0 && (
                  <div className="flex justify-between text-green-700">
                    <dt>Descuento</dt>
                    <dd className="tabular-nums">−{precio(descuento)}</dd>
                  </div>
                )}
                <div className="mt-1 flex items-end justify-between border-t border-gray-100 pt-2.5">
                  <dt className="text-sm font-bold text-[#1E1E24]">Total</dt>
                  <dd className="text-xl font-black leading-none tabular-nums text-[#E63946]">{precio(total)}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}