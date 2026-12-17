import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BsCreditCard, BsGeoAltFill, BsInbox, BsPerson, BsShop } from "react-icons/bs";
import { useWebSocket } from "../../context/WebSocketContext";
import { usePedidosADMIN } from "../../hooks/usePedidos";
import { PedidoRead, PedidosFiltros } from "../../models/Pedido";
import { tipoOrden } from "../../models/BaseApi";
import Paginacion from "../../components/Paginacion";

/* ========================================================================== */
/*                              TIPOS Y CONSTANTES                            */
/* ========================================================================== */

type EstadoPedido = NonNullable<ReturnType<typeof usePedidosADMIN>["estados"]>[number];
type Pestana = "proceso" | "completados";


// ⚠️ Las únicas reglas que no se pueden deducir de `orden` y `es_terminal`.
// Si el back agrega flags al estado (ver nota), estas constantes se borran.
const CODIGO_PENDIENTE = "PENDIENTE";   // en envíos se confirma solo; en retiro, a mano
const CODIGO_EN_CAMINO = "EN_CAMINO";   // los retiros en el local lo saltean
const CODIGO_CANCELADO = "CANCELADO";   // no es parte del avance normal
const ULTIMO_CANCELABLE = "CONFIRMADO"; // se puede cancelar hasta este estado inclusive

/* ========================================================================== */
/*                                  HELPERS                                   */
/* ========================================================================== */

const formatoPrecio = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const formatoFecha = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
});

const aFecha = (fecha: string) =>
  new Date(fecha.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1"));

const formatearFecha = (fecha?: string | null) => {
  if (!fecha) return "Sin fecha";
  const date = aFecha(fecha);
  return Number.isNaN(date.getTime()) ? fecha : formatoFecha.format(date);
};

const precio = (valor?: string | number | null) => formatoPrecio.format(Number(valor) || 0);

const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);

const estiloEstado = (estado?: EstadoPedido) =>
  !estado
    ? "bg-gray-100 text-gray-500"
    : estado.codigo === CODIGO_CANCELADO
      ? "bg-[#E63946]/10 text-[#E63946]"
      : estado.es_terminal
        ? "bg-green-50 text-green-700"
        : "bg-[#FFB703]/15 text-amber-700";

const claseBotonSecundario =
  "rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-50";

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function PaginaPedidosAdmin() {
  const navigate = useNavigate();

  const [filtrosPedidos, setFiltrosPedidos] = useState<PedidosFiltros>({ pagina: 1, completados: false , ordenFecha: tipoOrden.recientes});

  const { pedidos, estados , avanzar, cancelar, cantidad_registros } = usePedidosADMIN(filtrosPedidos);

  const [procesando, setProcesando] = useState<number[]>([]); // pedidos con una acción en curso
  const [confirmandoCancelar, setConfirmandoCancelar] = useState<number | null>(null);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const pestana: Pestana = filtrosPedidos.completados ? "completados" : "proceso";

  /* ----------------------------- Estados ----------------------------- */

  const estadosOrdenados = useMemo(
    () => [...(estados ?? [])].sort((a, b) => a.orden - b.orden),
    [estados]
  );

  const mapaEstados = useMemo(
    () => new Map(estadosOrdenados.map((e) => [e.codigo, e])),
    [estadosOrdenados]
  );

  const ordenLimiteCancelar = mapaEstados.get(ULTIMO_CANCELABLE)?.orden ?? 0;

  // El siguiente es el de menor orden mayor al actual, salteando:
  // - el cancelado (no es un avance)
  // - "en camino" si el pedido es retiro en el local
  // Un envío en "pendiente" no avanza a mano: se confirma solo.
  const siguienteDe = (pedido: PedidoRead, actual?: EstadoPedido) => {
    if (!actual || actual.es_terminal) return undefined;

    const esRetiro = !pedido.direccion_entrega;
    if (actual.codigo === CODIGO_PENDIENTE && !esRetiro) return undefined;

    return estadosOrdenados.find(
      (e) =>
        e.orden > actual.orden &&
        e.codigo !== CODIGO_CANCELADO &&
        !(esRetiro && e.codigo === CODIGO_EN_CAMINO)
    );
  };

  const puedeCancelar = (actual?: EstadoPedido) =>
    !!actual && !actual.es_terminal && actual.orden <= ordenLimiteCancelar;

  const textoAccion = (actual: EstadoPedido, siguiente: EstadoPedido) =>
    actual.codigo === CODIGO_PENDIENTE ? "Confirmar pedido" : `Marcar como ${minuscula(siguiente.codigo)}`;

  /* ----------------------------- Derivados ----------------------------- */

  // En proceso: los más viejos primero (orden de atención). Completados: los más recientes.
  const visibles = useMemo(() => {
    const fecha = (p: PedidoRead) => aFecha(p.created_at).getTime() || 0;
    return [...(pedidos ?? [])].sort((a, b) =>
      pestana === "proceso" ? fecha(a) - fecha(b) : fecha(b) - fecha(a)
    );
  }, [pedidos, pestana]);

  // undefined mientras carga (react-query), por eso no se compara con null
  const cargando = !pedidos || !estados;

  /* ------------------------------ Acciones ------------------------------ */

  const cambiarPestana = (nueva: Pestana) => {
    setConfirmandoCancelar(null);
    setFiltrosPedidos((prev) => ({ ...prev, pagina: 1, completados: nueva === "completados" }));
  };

  const cambiarEstado = async (pedido_id: number) => {
    await avanzar.mutateAsync(pedido_id)
  };

  const cancelarPedido = async(pedido_id: number) => {
    await cancelar.mutateAsync(pedido_id)
  }

  const manejarTecladoTabs = (e: ReactKeyboardEvent<HTMLButtonElement>, indice: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nuevo = indice === 0 ? 1 : 0;
    cambiarPestana(nuevo === 0 ? "proceso" : "completados");
    tabsRef.current[nuevo]?.focus();
  };

  /* -------------------------------- Render -------------------------------- */

  const tabs: { id: Pestana; texto: string }[] = [
    { id: "proceso", texto: "En proceso" },
    { id: "completados", texto: "Completados" },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">

        {/* --- ENCABEZADO --- */}
        <h1 className="text-xl font-black tracking-tight text-[#E63946]">Pedidos</h1>

        {/* --- PESTAÑAS --- */}
        <div role="tablist" aria-label="Estado de los pedidos" className="flex gap-5 border-b border-gray-200">
          {tabs.map((tab, indice) => {
            const activa = pestana === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabsRef.current[indice] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={activa}
                aria-controls="panel-pedidos"
                tabIndex={activa ? 0 : -1}
                onClick={() => cambiarPestana(tab.id)}
                onKeyDown={(e) => manejarTecladoTabs(e, indice)}
                className={`-mb-px flex items-center gap-1.5 border-b-2 px-1 pb-2.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:text-[#1E1E24] ${
                  activa
                    ? "border-[#E63946] text-[#E63946]"
                    : "border-transparent text-gray-400 hover:text-[#1E1E24]"
                }`}
              >
                {tab.texto}
                {activa && !cargando && (
                  <span className="rounded-full bg-[#E63946]/10 px-1.5 py-px text-[10px] tabular-nums">
                    {visibles.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* --- LISTADO --- */}
        <div id="panel-pedidos" role="tabpanel" aria-labelledby={`tab-${pestana}`}>
          {cargando ? (
            <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando pedidos">
              {Array.from({ length: 3 }).map((_, i) => (
                <li key={i} className="flex animate-pulse flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4">
                  <div className="flex justify-between">
                    <div className="flex flex-col gap-1.5">
                      <div className="h-4 w-32 rounded-full bg-gray-100" />
                      <div className="h-3 w-48 rounded-full bg-gray-100" />
                    </div>
                    <div className="h-5 w-20 rounded-full bg-gray-100" />
                  </div>
                  <div className="h-3 w-56 rounded-full bg-gray-100" />
                  <div className="flex justify-end gap-2 border-t border-gray-50 pt-3">
                    <div className="h-7 w-24 rounded-full bg-gray-100" />
                    <div className="h-7 w-28 rounded-full bg-gray-100" />
                  </div>
                </li>
              ))}
            </ul>
          ) : visibles.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 bg-white px-4 py-12 text-center">
              <BsInbox className="text-3xl text-gray-300" />
              <span className="text-sm font-medium text-gray-400">
                {pestana === "proceso" ? "No hay pedidos en proceso." : "Todavía no hay pedidos completados."}
              </span>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {visibles.map((pedido) => {
                const estado = mapaEstados.get(pedido.estado_codigo);
                const siguiente = siguienteDe(pedido, estado);
                const cancelable = puedeCancelar(estado) && mapaEstados.has(CODIGO_CANCELADO);
                const ocupado = procesando.includes(pedido.id);
                const confirmando = confirmandoCancelar === pedido.id;
                const direccion = pedido.direccion_entrega;
                const esperandoConfirmacion =
                  estado?.codigo === CODIGO_PENDIENTE && !!direccion; // envío: se confirma solo

                return (
                  <li
                    key={pedido.id}
                    className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs transition-colors hover:border-gray-200"
                  >
                    {/* Cabecera */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-black text-[#1E1E24]">Pedido #{pedido.id}</h2>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${estiloEstado(estado)}`}>
                            {estado?.codigo ?? pedido.estado_codigo}
                          </span>
                        </div>

                        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-gray-400">
                          <span className="flex items-center gap-1 font-medium text-gray-500">
                            <BsPerson aria-hidden="true" />
                            {pedido.usuario?.nombre ?? `Cliente #${pedido.usuario_id}`}
                          </span>
                      
                          <span aria-hidden="true">·</span>
                          <span className="flex items-center gap-1">
                            <BsCreditCard aria-hidden="true" />
                            {pedido.forma_pago?.codigo ?? pedido.forma_pago_codigo}
                          </span>
                        </span>
                      </div>

                      <span className="shrink-0 text-lg font-black leading-none tabular-nums text-[#E63946]">
                        {precio(pedido.total)}
                      </span>
                    </div>

                    {/* Entrega */}
                    {direccion ? (
                      <span className="flex items-start gap-1.5 text-xs text-gray-500">
                        <BsGeoAltFill className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />
                        <span>
                          {direccion.calle.trim()} {direccion.altura}, {direccion.ciudad}, {direccion.provincia}
                        </span>
                      </span>
                    ) : (
                      <span className="flex w-fit items-center gap-1.5 rounded-full bg-[#1E1E24]/5 px-2.5 py-1 text-xs font-semibold text-[#1E1E24]">
                        <BsShop className="shrink-0" aria-hidden="true" />
                        Retiro en el local
                      </span>
                    )}

                    {/* Notas */}
                    {pedido.notas?.trim() && (
                      <p className="rounded-xl border border-[#FFB703]/30 bg-[#FFB703]/10 px-3 py-2 text-xs text-amber-800">
                        <span className="font-semibold">Nota:</span> {pedido.notas}
                      </p>
                    )}

                    {/* Pie: acciones */}
                    <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-[11px] text-gray-400">
                        <time dateTime={pedido.created_at}>{formatearFecha(pedido.created_at)}</time>
                      </span>

                      {confirmando ? (
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <span className="text-xs font-semibold text-[#E63946]">¿Cancelar este pedido?</span>
                          <button
                            type="button"
                            onClick={() => setConfirmandoCancelar(null)}
                            disabled={ocupado}
                            className={claseBotonSecundario}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            onClick={() => cancelarPedido(pedido.id)}
                            disabled={ocupado}
                            className="flex items-center gap-1.5 rounded-full bg-[#E63946] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#E63946]/90 disabled:opacity-50"
                          >
                            {ocupado && <Spinner />}
                            Sí, cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/control/pedido/${pedido.id}`)}
                            className={claseBotonSecundario}
                          >
                            Ver detalle
                          </button>

                          {(pedido.estado_codigo != "ENTREGADO" && pedido.estado_codigo != "CANCELADO") && (
                            <button
                              type="button"
                              onClick={() => setConfirmandoCancelar(pedido.id)}
                              disabled={ocupado}
                              className="rounded-full border border-[#E63946]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#E63946] transition-colors hover:border-[#E63946] hover:bg-[#E63946] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946] disabled:opacity-50"
                            >
                              Cancelar
                            </button>
                          )}

                          {(pedido.estado_codigo != "ENTREGADO" && pedido.estado_codigo != "CANCELADO")  && (
                            <button
                              type="button"
                              onClick={() =>
                                cambiarEstado(pedido.id)}
                              disabled={ocupado}
                              className="flex items-center gap-1.5 rounded-full bg-[#1E1E24] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#32323c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2 disabled:opacity-50"
                            >
                              {ocupado && <Spinner />}
                              Avanzar estado
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <Paginacion pagina={filtrosPedidos.pagina ? filtrosPedidos.pagina : 1} onCambiar={(valor) => setFiltrosPedidos({...filtrosPedidos, pagina: valor})} totalPaginas={1} visibles={5} />
    </div>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white"
    />
  );
}