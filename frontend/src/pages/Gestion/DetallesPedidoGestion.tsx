import { useParams } from "react-router-dom";
import {
  BsBoxArrowUpRight,
  BsCreditCard,
  BsGeoAltFill,
  BsImage,
  BsPerson,
  BsShop,
} from "react-icons/bs";
import { usePedidoCompleto } from "../../hooks/usePedidos";

/* ========================================================================== */
/*                              CONSTANTES Y HELPERS                          */
/* ========================================================================== */

// Temporal, hasta que la descripción venga del back
const ESTADOS: Record<string, { texto: string; clase: string; punto: string }> = {
  PENDIENTE:  { texto: "Pendiente de confirmación", clase: "bg-gray-100 text-gray-600",          punto: "bg-gray-400" },
  CONFIRMADO: { texto: "Confirmado por el local",   clase: "bg-blue-50 text-blue-700",           punto: "bg-blue-500" },
  EN_PREP:    { texto: "En preparación",            clase: "bg-[#FFB703]/15 text-amber-700",     punto: "bg-[#FFB703]" },
  LISTO:      { texto: "Listo para retirar",        clase: "bg-teal-50 text-teal-700",           punto: "bg-teal-500" },
  EN_CAMINO:  { texto: "En camino al cliente",      clase: "bg-indigo-50 text-indigo-700",       punto: "bg-indigo-500" },
  ENTREGADO:  { texto: "Entregado al cliente",      clase: "bg-green-50 text-green-700",         punto: "bg-green-500" },
  CANCELADO:  { texto: "Pedido cancelado",          clase: "bg-[#E63946]/10 text-[#E63946]",     punto: "bg-[#E63946]" },
};

const textoEstado = (codigo: string) => ESTADOS[codigo]?.texto ?? codigo;

const formatoPrecio = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const precio = (valor?: string | number | null) => formatoPrecio.format(Number(valor) || 0);

const formatoFechaLarga = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeStyle: "short",
  hourCycle: "h23",
});
const formatoFechaCorta = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// Acepta "2026-12-15T00:42:48.666463" y "2026-12-17T00:59:51.104471-03:00"
const aFecha = (fecha: string) => new Date(fecha.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1"));

// Tiempo entre dos eventos: "5 min", "1 h 20 min", "2 d 3 h"
const duracion = (ms: number) => {
  const minutos = Math.round(ms / 60000);
  if (minutos < 1) return "menos de 1 min";
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const restoMin = minutos % 60;
  if (horas < 24) return restoMin ? `${horas} h ${restoMin} min` : `${horas} h`;
  const dias = Math.floor(horas / 24);
  const restoHoras = horas % 24;
  return restoHoras ? `${dias} d ${restoHoras} h` : `${dias} d`;
};

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function PaginaDetallePedidoAdmin() {
  const { id } = useParams<{ id: string }>();
  const { pedido } = usePedidoCompleto(Number(id));

  if (!pedido) return <div className="p-8 text-center text-sm text-gray-400">Cargando...</div>;

  const estado = ESTADOS[pedido.estado_codigo];
  const direccion = pedido.direccion_entrega;
  const articulos = pedido.detalles_producto.reduce((t, d) => t + d.cantidad, 0);
  const descuento = Number(pedido.descuento) || 0;

  // Línea de tiempo: creación + cada cambio de estado, en orden cronológico
  const eventos = [
    { titulo: "Pedido creado", fecha: pedido.created_at, codigo: "", desde: "" },
    ...pedido.historial.map((h) => ({
      titulo: textoEstado(h.estado_hacia.codigo),
      fecha: h.created_at,
      codigo: h.estado_hacia.codigo,
      desde: h.estado_desde,
    })),
  ].sort((a, b) => aFecha(a.fecha).getTime() - aFecha(b.fecha).getTime());

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">

        {/* --- ENCABEZADO --- */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-100 pb-3">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl font-black tracking-tight text-[#1E1E24]">
              Pedido <span className="text-[#E63946]">#{pedido.id}</span>
            </h1>
            <time dateTime={pedido.created_at} className="text-xs text-gray-400">
              {formatoFechaLarga.format(aFecha(pedido.created_at))}
            </time>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${estado?.clase ?? "bg-gray-100 text-gray-600"}`}>
            {textoEstado(pedido.estado_codigo)}
          </span>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-3">

          {/* ========================= COLUMNA IZQUIERDA ========================= */}
          <div className="flex flex-col gap-4 lg:col-span-2">

            {/* --- PRODUCTOS --- */}
            <section className="flex flex-col gap-2" aria-label="Productos del pedido">
              <div className="flex items-end justify-between px-1">
                <h2 className="text-sm font-bold text-[#1E1E24]">Productos</h2>
                <span className="text-xs text-gray-400">
                  {articulos} {articulos === 1 ? "artículo" : "artículos"}
                </span>
              </div>

              <ul className="flex flex-col gap-2">
                {pedido.detalles_producto.map((d) => {
                  const imagen = d.producto.imagenes[0]?.url;
                  return (
                    <li
                      key={d.id}
                      className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[#FAFAFA]">
                        {imagen ? (
                          <img src={imagen} alt={d.producto.nombre} className="h-full w-full object-cover" />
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
                        {precio(Number(d.precio))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* --- HISTORIAL --- */}
            <section className="flex flex-col gap-2" aria-label="Historial del pedido">
              <h2 className="px-1 text-sm font-bold text-[#1E1E24]">Historial</h2>

              <ol className="flex flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
                {eventos.map((ev, i) => {
                  const anterior = eventos[i - 1];
                  const esUltimo = i === eventos.length - 1;

                  return (
                    <li key={`${ev.fecha}-${i}`} className={`relative flex gap-3 ${esUltimo ? "" : "pb-4"}`}>
                      {/* Línea hasta el siguiente evento */}
                      {!esUltimo && (
                        <span aria-hidden="true" className="absolute left-[7px] top-4 h-full w-0.5 bg-gray-100" />
                      )}

                      <span
                        aria-hidden="true"
                        className={`relative z-10 mt-0.5 h-4 w-4 shrink-0 rounded-full border-[3px] border-white shadow-[0_0_0_1px_#E5E7EB] ${
                          ESTADOS[ev.codigo]?.punto ?? "bg-gray-300"
                        }`}
                      />

                      <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-col">
                          <span className="text-xs font-semibold text-[#1E1E24]">{ev.titulo}</span>
                          {ev.desde && (
                            <span className="text-[11px] text-gray-400">desde {textoEstado(ev.codigo)}</span>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col items-end">
                          <time dateTime={ev.fecha} className="text-[11px] tabular-nums text-gray-500">
                            {formatoFechaCorta.format(aFecha(ev.fecha))}
                          </time>
                          {anterior && (
                            <span className="text-[10px] tabular-nums text-gray-400">
                              +{duracion(aFecha(ev.fecha).getTime() - aFecha(anterior.fecha).getTime())}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          {/* ========================= COLUMNA DERECHA ========================= */}
          <aside className="flex flex-col gap-2 lg:sticky lg:top-16">
            <h2 className="px-1 text-sm font-bold text-[#1E1E24]">Resumen</h2>

            <div className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
              {/* Cliente */}
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-gray-400">Cliente</span>
                <span className="flex items-center gap-1.5 text-xs text-[#1E1E24]">
                  <BsPerson className="shrink-0 text-gray-400" aria-hidden="true" />
                  <span className="font-semibold">
                    {pedido.usuario.nombre} {pedido.usuario.apellido}
                  </span>
                  <span className="text-gray-400">#{pedido.usuario_id}</span>
                </span>
              </div>

              {/* Entrega */}
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-gray-400">Entrega</span>
                {direccion ? (
                  <span className="flex items-start gap-1.5 text-xs text-[#1E1E24]">
                    <BsGeoAltFill className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />
                    <span className="flex flex-col">
                      <span className="font-semibold">{direccion.alias}</span>
                      <span>
                        {direccion.calle.trim()} {direccion.altura}
                      </span>
                      <span className="text-gray-500">
                        {direccion.ciudad}, {direccion.provincia} · CP {direccion.codigo_postal}
                      </span>
                    </span>
                  </span>
                ) : (
                  <span className="flex w-fit items-center gap-1.5 rounded-full bg-[#1E1E24]/5 px-2.5 py-1 text-xs font-semibold text-[#1E1E24]">
                    <BsShop aria-hidden="true" />
                    Retiro en el local
                  </span>
                )}
              </div>

              {/* Pago */}
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-gray-400">Forma de pago</span>
                <span className="flex items-center gap-1.5 text-xs text-[#1E1E24]">
                  <BsCreditCard className="text-gray-400" aria-hidden="true" />
                  {pedido.forma_pago.codigo}
                </span>
                {pedido.init_point && (
                  <a
                    href={pedido.init_point}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-fit items-center gap-1 text-[11px] font-semibold text-[#E63946] hover:underline"
                  >
                    Link de pago
                    <BsBoxArrowUpRight className="text-[10px]" aria-hidden="true" />
                  </a>
                )}
              </div>

              {/* Notas */}
              {pedido.notas && (
                <p className="rounded-xl border border-[#FFB703]/30 bg-[#FFB703]/10 px-3 py-2 text-xs text-amber-800">
                  <span className="font-semibold">Nota:</span> {pedido.notas}
                </p>
              )}

              {/* Desglose */}
              <dl className="flex flex-col gap-1.5 border-t border-gray-100 pt-3 text-xs">
                <div className="flex justify-between text-gray-500">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums text-[#1E1E24]">{precio(pedido.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-gray-500">
                  <dt>Envío</dt>
                  <dd className="tabular-nums text-[#1E1E24]">{precio(pedido.costo_envio)}</dd>
                </div>
                {descuento > 0 && (
                  <div className="flex justify-between text-green-700">
                    <dt>Descuento</dt>
                    <dd className="tabular-nums">−{precio(descuento)}</dd>
                  </div>
                )}
                <div className="mt-1 flex items-end justify-between border-t border-gray-100 pt-2.5">
                  <dt className="text-sm font-bold text-[#1E1E24]">Total</dt>
                  <dd className="text-xl font-black leading-none tabular-nums text-[#E63946]">
                    {precio(pedido.total)}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}