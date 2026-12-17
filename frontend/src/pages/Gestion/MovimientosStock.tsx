import { BsCaretDownFill, BsCaretUpFill, BsDash, BsInbox, BsReceipt } from "react-icons/bs";
import { useMovimientos } from "../../hooks/useMovimientoStock";
import { TipoMovimiento } from "../../models/MovimientoStock";


/* ========================================================================== */
/*                              CONSTANTES Y HELPERS                          */
/* ========================================================================== */

type Movimiento = NonNullable<ReturnType<typeof useMovimientos>["movimientos"]>[number];
type Signo = 1 | -1 | 0;

// Fuera del componente para que la referencia no cambie en cada render
const FILTROS_MOVIMIENTOS = {};

const formatoFecha = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", hourCycle: "h23" });
const formatoCantidad = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 });

const formatearFecha = (fecha?: string | null) => {
    if (!fecha) return "Sin fecha";

    // "2026-12-16 13:49:00.123456" → "2026-12-16T13:49:00.123"
    // (Safari no acepta el espacio en lugar de la T ni más de 3 decimales)
    const normalizada = fecha.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
    const date = new Date(normalizada);

    return Number.isNaN(date.getTime()) ? fecha : formatoFecha.format(date);
};

const formatearTipo = (tipo: string) => tipo.charAt(0) + tipo.slice(1).toLowerCase();

// Todas las cantidades llegan positivas: el signo sale del tipo.
// En los ajustes, de comparar el stock anterior con el nuevo.
const obtenerSigno = (ms: Movimiento): Signo => {
    if (ms.tipo === TipoMovimiento.AJUSTE) {
        const diferencia = Number(ms.stock_nuevo) - Number(ms.stock_anterior);
        return diferencia > 0 ? 1 : diferencia < 0 ? -1 : 0;
    }
    return ms.tipo === TipoMovimiento.INGRESO || ms.tipo === TipoMovimiento.DEVOLUCION ? 1 : -1;
};

const ESTILOS: Record<Signo, {
    Icono: typeof BsCaretUpFill;
    prefijo: string;
    circulo: string;
    cantidad: string;
    etiqueta: string;
}> = {
    1: {
        Icono: BsCaretUpFill,
        prefijo: "+",
        circulo: "bg-green-50 text-green-600",
        cantidad: "text-green-600",
        etiqueta: "bg-green-50 text-green-700",
    },
    [-1]: {
        Icono: BsCaretDownFill,
        prefijo: "−",
        circulo: "bg-[#E63946]/10 text-[#E63946]",
        cantidad: "text-[#E63946]",
        etiqueta: "bg-[#E63946]/10 text-[#E63946]",
    },
    0: {
        Icono: BsDash,
        prefijo: "±",
        circulo: "bg-gray-100 text-gray-400",
        cantidad: "text-gray-400",
        etiqueta: "bg-gray-100 text-gray-500",
    },
};

/* ========================================================================== */
/*                                 COMPONENTE                                 */
/* ========================================================================== */

export default function Inventario() {
    const { movimientos } = useMovimientos(FILTROS_MOVIMIENTOS);

    const cargando = movimientos === undefined;
    const vacio = !cargando && movimientos.length === 0;

    return (
        <div className="flex w-full justify-center px-4 py-6">
            <div className="flex w-full max-w-2xl flex-col gap-4">

                {/* Encabezado */}
                <div className="flex items-end justify-between gap-4 border-b border-gray-100 pb-3">
                    <h1 className="text-xl font-black tracking-tight text-[#1E1E24]">
                        Movimientos de <span className="text-[#E63946]">stock</span>
                    </h1>
                    {!cargando && !vacio && (
                        <span className="text-xs font-medium text-gray-400">
                            {movimientos.length} {movimientos.length === 1 ? "movimiento" : "movimientos"}
                        </span>
                    )}
                </div>

                {/* Lista */}
                {cargando ? (
                    <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando movimientos">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <li
                                key={i}
                                className="flex animate-pulse items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3"
                            >
                                <div className="h-9 w-9 shrink-0 rounded-full bg-gray-100" />
                                <div className="flex flex-1 flex-col gap-1.5">
                                    <div className="h-3.5 w-2/5 rounded-full bg-gray-100" />
                                    <div className="h-3 w-1/4 rounded-full bg-gray-100" />
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                    <div className="h-5 w-14 rounded-full bg-gray-100" />
                                    <div className="h-3.5 w-12 rounded-full bg-gray-100" />
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : vacio ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 bg-[#FAFAFA] px-4 py-12 text-center">
                        <BsInbox className="text-3xl text-gray-300" />
                        <span className="text-sm font-medium text-gray-400">
                            No hay movimientos registrados todavía.
                        </span>
                    </div>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {movimientos.map((ms) => {
                            const estilo = ESTILOS[obtenerSigno(ms)];
                            const esAjuste = ms.tipo === TipoMovimiento.AJUSTE;
                            const nombre = ms.ingrediente?.nombre ?? ms.producto?.nombre ?? "—";
                            const tipoItem = ms.ingrediente ? "Ingrediente" : "Producto";
                            // La unidad viene en el propio movimiento; si falta y es producto, son unidades
                            const unidad = ms.unidad_medida?.simbolo ?? (ms.producto ? "u" : "");

                            return (
                                <li
                                    key={ms.id}
                                    className="flex items-center min-h-12 gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-xs transition-colors hover:border-gray-200"
                                >
                                    {/* Ícono */}
                                    <div
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${estilo.circulo}`}
                                        aria-hidden="true"
                                    >
                                        <estilo.Icono />
                                    </div>

                                    {/* Detalle */}
                                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <h2 className="truncate text-sm font-bold text-[#1E1E24]">{nombre}</h2>
                                        {/* 
                                        <span className="text-xs text-gray-400">
                                            {tipoItem} · <time dateTime={ms.create_at}>{formatearFecha(ms.create_at)}</time>
                                        </span> */}


                                        <span className="text-[11px] text-gray-400">
                                            Stock: {formatoCantidad.format(Number(ms.stock_anterior))}{ms.unidad_medida.simbolo.toUpperCase()} →{" "}
                                            <span className="font-semibold text-gray-500">
                                                {formatoCantidad.format(Number(ms.stock_nuevo))}{ms.unidad_medida.simbolo.toUpperCase()}
                                            </span>
                                        </span>


                                        {ms.pedido && (
                                            <span className="mt-0.5 inline-flex w-fit max-w-full items-center gap-1 rounded-full border border-gray-100 bg-[#FAFAFA] px-2 py-0.5 text-[11px] font-medium text-gray-500">
                                                <BsReceipt className="shrink-0" />
                                                <span className="truncate">
                                                    Pedido #{ms.pedido.id}
                                                    {ms.pedido.usuario?.nombre && ` · ${ms.pedido.usuario.nombre}`}
                                                </span>
                                            </span>
                                        )}
                                    </div>

                                    {/* Cantidad + tipo */}
                                    <div className="flex shrink-0 flex-col items-end gap-1">
                                        <span className={`text-xl font-black tabular-nums leading-none ${estilo.cantidad}`}>
                                            {estilo.prefijo}
                                            {formatoCantidad.format(Math.abs(Number(ms.cantidad)))}
                                            {unidad && <span className="ml-0.5 text-xs font-bold">{unidad}</span>}
                                        </span>

                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${estilo.etiqueta}`}>
                                            {formatearTipo(ms.tipo)}
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}