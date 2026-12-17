import { useNavigate } from "react-router-dom";
import { usePedidosUsuario } from "../../hooks/usePedidos";
import { useState } from "react";
import { PedidoRead, PedidosFiltros } from "../../models/Pedido";
import Paginacion from "../../components/Paginacion";
import { tipoOrden } from "../../models/BaseApi";
import { BsGeoAltFill, BsReceipt, BsShop } from "react-icons/bs";
import { useFeedback } from "../../context/FeedbackContext";

const API_URL = "http://localhost:8000";

const formatoPrecio = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const formatoFecha = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23" });
const formatearFecha = (fecha: string) =>
  formatoFecha.format(new Date(fecha.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1")));

// Color y texto de cada estado (temporal, hasta que vengan del back)
const ESTADOS: Record<string, { texto: string; clase: string }> = {
  PENDIENTE:  { texto: "Pendiente",      clase: "bg-gray-100 text-gray-600" },
  CONFIRMADO: { texto: "Confirmado",     clase: "bg-blue-50 text-blue-700" },
  EN_PREP:    { texto: "En preparación", clase: "bg-[#FFB703]/15 text-amber-700" },
  LISTO:      { texto: "Listo",          clase: "bg-teal-50 text-teal-700" },
  EN_CAMINO:  { texto: "En camino",      clase: "bg-indigo-50 text-indigo-700" },
  ENTREGADO:  { texto: "Entregado",      clase: "bg-green-50 text-green-700" },
  CANCELADO:  { texto: "Cancelado",      clase: "bg-[#E63946]/10 text-[#E63946]" },
};

const claseBotonSecundario =
  "rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-[#1E1E24] transition-colors hover:border-[#FFB703] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703]";

export default function PaginaPedidos() {
  const navigate = useNavigate();
  const { toast, manejarError } = useFeedback();
  const [filtrosPedidos, setFiltrosPedidos] = useState<PedidosFiltros>({ pagina: 1, ordenFecha: tipoOrden.recientes });
  const { pedidos, cantidad_registros } = usePedidosUsuario(filtrosPedidos);

  const totalPaginas = pedidos?.length ? Math.ceil((cantidad_registros ?? 0) / pedidos.length) : 0;

  const cancelar = async (pedido: PedidoRead) => {
    const res = await fetch(`${API_URL}/pedidos/${pedido.id}/estado`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado_pedido_codigo: "CANCELADO" }),
    });
    if (!res.ok) return manejarError(res, "No se pudo cancelar el pedido.");
    toast(`Pedido #${pedido.id} cancelado`, "success");
  };

  return (
    <div className="flex w-full justify-center px-4 py-6">
      <div className="flex w-full max-w-2xl flex-col gap-4">

        {/* Encabezado */}
        <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
          <h1 className="text-xl font-black tracking-tight text-[#1E1E24]">
            Mis <span className="text-[#E63946]">pedidos</span>
          </h1>
        </div>

        {/* Tarjetas */}
        <ul className="flex flex-col gap-2">
          {pedidos?.map((pedido) => (
            <li
              key={pedido.id}
              className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs transition-colors hover:border-gray-200"
            >
              {/* Ícono */}
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E63946]/10 text-[#E63946]"
                aria-hidden="true"
              >
                <BsReceipt />
              </div>

              {/* Datos */}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#1E1E24]">Pedido #{pedido.id}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      ESTADOS[pedido.estado_codigo]?.clase ?? "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {ESTADOS[pedido.estado_codigo]?.texto ?? pedido.estado_codigo}
                  </span>
                </div>

                <time dateTime={pedido.created_at} className="text-xs text-gray-400">
                  {formatearFecha(pedido.created_at)}
                </time>

                <span className="flex min-w-0 items-center gap-1 text-xs text-gray-500">
                  {pedido.direccion_entrega ? (
                    <>
                      <BsGeoAltFill className="shrink-0 text-gray-400" aria-hidden="true" />
                      <span className="truncate">
                        {pedido.direccion_entrega.calle.trim()} {pedido.direccion_entrega.altura}
                      </span>
                    </>
                  ) : (
                    <>
                      <BsShop className="shrink-0 text-gray-400" aria-hidden="true" />
                      Retiro en el local
                    </>
                  )}
                </span>
              </div>

              {/* Total + acciones */}
              <div className="flex shrink-0 flex-col items-end gap-2">
                <span className="text-lg font-black leading-none tabular-nums text-[#E63946]">
                  {formatoPrecio.format(Number(pedido.total))}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => cancelar(pedido)}
                    className="rounded-full border border-[#E63946]/40 bg-white px-3 py-1 text-xs font-semibold text-[#E63946] transition-colors hover:border-[#E63946] hover:bg-[#E63946] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E63946]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/usuario/mis-pedidos/${pedido.id}`)}
                    className={claseBotonSecundario}
                  >
                    Ver detalle
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <Paginacion
          onCambiar={(valor) => setFiltrosPedidos((prev) => ({ ...prev, pagina: valor }))}
          pagina={filtrosPedidos.pagina ?? 1}
          totalPaginas={totalPaginas}
          visibles={5}
        />
      </div>
    </div>
  );
}