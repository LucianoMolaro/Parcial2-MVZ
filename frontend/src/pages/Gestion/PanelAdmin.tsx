import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BsCheckCircleFill, BsExclamationTriangleFill } from "react-icons/bs";
import { useProductos } from "../../hooks/useProductos";
import { usePedidosADMIN } from "../../hooks/usePedidos";
import { PedidosFiltros } from "../../models/Pedido";
import { ProductosFiltros } from "../../models/Producto";

/* ========================================================================== */
/*                              CONSTANTES Y HELPERS                          */
/* ========================================================================== */

// Fuera del componente para que la referencia no cambie en cada render
const FILTROS_PRODUCTOS: ProductosFiltros = {};
const FILTROS_EN_PROCESO: PedidosFiltros = { pagina: 1, completados: false };
const FILTROS_COMPLETADOS: PedidosFiltros = { pagina: 1, completados: true };

// Un color por estado, asignado por `orden` (validado para daltonismo)
const COLORES_ESTADOS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#ec4647"];

const formatoPrecio = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const formatoPrecioCorto = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  notation: "compact",
  maximumFractionDigits: 1,
});
const formatoDia = new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric" });

const aFecha = (fecha?: string | null) =>
  fecha ? new Date(fecha.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1")) : null;

const estiloTooltip = {
  fontFamily: "inherit",
  fontSize: "11px",
  borderRadius: "12px",
  border: "1px solid #F3F4F6",
  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
};

const claseTarjeta = "flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs";

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function PaginaDashboard() {
  const { productos } = useProductos(FILTROS_PRODUCTOS);
  const enProceso = usePedidosADMIN(FILTROS_EN_PROCESO);
  const completados = usePedidosADMIN(FILTROS_COMPLETADOS);

  const cargando = !productos || !enProceso.pedidos || !completados.pedidos;

  const pedidos = useMemo(
    () => [...(enProceso.pedidos ?? []), ...(completados.pedidos ?? [])],
    [enProceso.pedidos, completados.pedidos]
  );

  /* ----------------------------- Estados ----------------------------- */

  const estadosOrdenados = useMemo(
    () => [...(enProceso.estados ?? completados.estados ?? [])].sort((a, b) => a.orden - b.orden),
    [enProceso.estados, completados.estados]
  );

  // De los terminales, el de menor orden es la entrega; los demás, cancelaciones
  const terminales = estadosOrdenados.filter((e) => e.es_terminal);
  const codigoEntregado = terminales[0]?.codigo;
  const codigosCancelados = new Set(terminales.slice(1).map((e) => e.codigo));

  /* ------------------------------- KPIs ------------------------------- */

  const entregados = pedidos.filter((p) => p.estado_codigo === codigoEntregado);
  const totalVentas = entregados.reduce((s, p) => s + Number(p.total), 0);
  const ticketPromedio = entregados.length > 0 ? totalVentas / entregados.length : 0;
  const cantidadEnProceso = enProceso.pedidos?.length ?? 0;

  const sinStock = (productos ?? []).filter((p) => (Number(p.stock_cantidad) || 0) <= 0);

  /* ------------------------------ Gráficos ------------------------------ */

  // Ventas de los últimos 7 días (sin cancelados)
  const dataVentasDias = useMemo(() => {
    const hoy = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const dia = new Date(hoy);
      dia.setDate(hoy.getDate() - (6 - i));
      const total = pedidos
        .filter((p) => !codigosCancelados.has(p.estado_codigo))
        .filter((p) => aFecha(p.created_at)?.toDateString() === dia.toDateString())
        .reduce((s, p) => s + Number(p.total), 0);
      return { name: formatoDia.format(dia), ventas: Math.round(total * 100) / 100 };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidos, estadosOrdenados]);

  // Pedidos por estado, en el orden del flujo
  const dataEstados = estadosOrdenados
    .map((estado, i) => ({
      name: estado.codigo,
      value: pedidos.filter((p) => p.estado_codigo === estado.codigo).length,
      color: COLORES_ESTADOS[i] ?? "#9CA3AF",
    }))
    .filter((e) => e.value > 0);

  // Productos finales con menos stock
  const dataStockBajo = (productos ?? [])
    .filter((p) => p.es_final)
    .map((p) => ({ name: p.nombre, stock: Number(p.stock_cantidad) || 0 }))
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 5);

  const metricas = [
    {
      titulo: "Ventas entregadas",
      valor: formatoPrecio.format(totalVentas),
      extra: `${entregados.length} ${entregados.length === 1 ? "pedido" : "pedidos"}`,
    },
    {
      titulo: "Pedidos",
      valor: String(pedidos.length),
      extra: `${cantidadEnProceso} en proceso`,
    },
    {
      titulo: "Ticket promedio",
      valor: formatoPrecio.format(ticketPromedio),
      extra: "por pedido entregado",
    },
  ];

  /* -------------------------------- Render -------------------------------- */

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-4 font-sans antialiased sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">

        {/* --- ENCABEZADO --- */}
        <h1 className="border-b border-gray-100 pb-3 text-xl font-black tracking-tight text-[#1E1E24]">
          Panel de <span className="text-[#E63946]">control</span>
        </h1>

        {/* --- KPIs --- */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metricas.map((kpi) => (
            <div key={kpi.titulo} className="flex flex-col gap-1 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
              <span className="text-[11px] font-semibold text-gray-400">{kpi.titulo}</span>
              <span className="text-xl font-black leading-tight tabular-nums text-[#1E1E24]">
                {cargando ? "—" : kpi.valor}
              </span>
              <span className="text-[11px] text-gray-400">{cargando ? "" : kpi.extra}</span>
            </div>
          ))}

          {/* Stock: con ícono + texto, nunca solo color */}
          <div className="flex flex-col gap-1 rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
            <span className="text-[11px] font-semibold text-gray-400">Sin stock</span>
            <span className="text-xl font-black leading-tight tabular-nums text-[#1E1E24]">
              {cargando ? "—" : `${sinStock.length} ${sinStock.length === 1 ? "producto" : "productos"}`}
            </span>
            {!cargando &&
              (sinStock.length > 0 ? (
                <span className="flex w-fit items-center gap-1 rounded-full bg-[#E63946]/10 px-2 py-0.5 text-[10px] font-semibold text-[#E63946]">
                  <BsExclamationTriangleFill aria-hidden="true" />
                  Revisar
                </span>
              ) : (
                <span className="flex w-fit items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                  <BsCheckCircleFill aria-hidden="true" />
                  Todo en orden
                </span>
              ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

          {/* --- VENTAS DIARIAS --- */}
          <section className={claseTarjeta}>
            <div>
              <h2 className="text-[11px] font-semibold text-gray-400">Tendencia de ventas</h2>
              <p className="text-sm font-bold text-[#1E1E24]">Últimos 7 días</p>
            </div>
            <div className="h-52 text-[11px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dataVentasDias} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#F3F4F6" />
                  <XAxis dataKey="name" stroke="#9CA3AF" tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#9CA3AF"
                    tickLine={false}
                    axisLine={false}
                    width={56}
                    tickFormatter={(v) => formatoPrecioCorto.format(Number(v))}
                  />
                  <Tooltip
                    contentStyle={estiloTooltip}
                    cursor={{ stroke: "#E5E7EB" }}
                    formatter={(v) => [formatoPrecio.format(Number(v)), "Ventas"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="ventas"
                    stroke="#E63946"
                    strokeWidth={2}
                    dot={{ r: 4, strokeWidth: 2, fill: "#fff" }}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* --- STOCK MÁS BAJO --- */}
          <section className={claseTarjeta}>
            <div>
              <h2 className="text-[11px] font-semibold text-gray-400">Inventario</h2>
              <p className="text-sm font-bold text-[#1E1E24]">Productos finales con menos stock</p>
            </div>
            {dataStockBajo.length === 0 ? (
              <p className="flex h-52 items-center justify-center text-xs text-gray-400">
                No hay productos finales cargados.
              </p>
            ) : (
              <div className="h-52 text-[11px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dataStockBajo}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                    barCategoryGap={6}
                  >
                    <CartesianGrid horizontal={false} stroke="#F3F4F6" />
                    <XAxis type="number" stroke="#9CA3AF" tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      stroke="#6B7280"
                      tickLine={false}
                      axisLine={false}
                      width={100}
                    />
                    <Tooltip
                      contentStyle={estiloTooltip}
                      cursor={{ fill: "#FAFAFA" }}
                      formatter={(v) => [`${v} u`, "Stock"]}
                    />
                    <Bar dataKey="stock" fill="#E63946" radius={[0, 4, 4, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* --- PEDIDOS POR ESTADO --- */}
          <section className={claseTarjeta}>
            <div>
              <h2 className="text-[11px] font-semibold text-gray-400">Flujo de pedidos</h2>
              <p className="text-sm font-bold text-[#1E1E24]">Pedidos por estado</p>
            </div>
            {dataEstados.length === 0 ? (
              <p className="flex h-52 items-center justify-center text-xs text-gray-400">
                Todavía no hay pedidos.
              </p>
            ) : (
              <div className="flex h-52 items-center gap-4">
                <div className="h-full w-1/2 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dataEstados}
                        dataKey="value"
                        innerRadius="60%"
                        outerRadius="85%"
                        paddingAngle={2}
                        stroke="#fff"
                        strokeWidth={2}
                      >
                        {dataEstados.map((e) => (
                          <Cell key={e.name} fill={e.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={estiloTooltip} formatter={(v, nombre) => [v, nombre]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Leyenda con nombre y cantidad: el color nunca va solo */}
                <ul className="flex w-1/2 flex-col gap-1.5">
                  {dataEstados.map((e) => (
                    <li key={e.name} className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex min-w-0 items-center gap-1.5 text-gray-600">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: e.color }} />
                        <span className="truncate">{e.name}</span>
                      </span>
                      <span className="font-bold tabular-nums text-[#1E1E24]">{e.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* --- ALERTAS DE STOCK --- */}
          <section className={claseTarjeta}>
            <div>
              <h2 className="text-[11px] font-semibold text-gray-400">Alertas de stock</h2>
              <p className="text-sm font-bold text-[#1E1E24]">Productos sin stock disponible</p>
            </div>
            {sinStock.length === 0 ? (
              <p className="flex h-52 flex-col items-center justify-center gap-2 text-xs text-gray-400">
                <BsCheckCircleFill className="text-2xl text-green-500" aria-hidden="true" />
                No hay alertas de stock.
              </p>
            ) : (
              <ul className="flex max-h-52 flex-col gap-1.5 overflow-y-auto scrollbar-hide">
                {sinStock.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#FAFAFA] px-3 py-2"
                  >
                    <span className="truncate text-xs font-semibold text-[#1E1E24]">{p.nombre}</span>
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#E63946]/10 px-2 py-0.5 text-[10px] font-semibold text-[#E63946]">
                      <BsExclamationTriangleFill aria-hidden="true" />
                      Sin stock
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}