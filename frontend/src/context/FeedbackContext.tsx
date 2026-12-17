import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode
} from "react";
import type { IconType } from "react-icons";
import {
    BsCheckCircleFill,
    BsExclamationTriangleFill,
    BsInfoCircleFill,
    BsXCircleFill
} from "react-icons/bs";

type TipoFeedback = "success" | "error" | "warning" | "info";

interface Feedback {
    tipo: TipoFeedback;
    titulo?: string;
    mensaje: string;
}

interface FeedbackContextType {
    mostrarFeedback: (feedback: Feedback) => void;
    cerrarFeedback: () => void;

    toast: (
        mensaje: string,
        tipo?: TipoFeedback
    ) => void;

    modal: (
        mensaje: string,
        titulo?: string,
        tipo?: TipoFeedback
    ) => void;

    manejarError: (
        res: Response,
        mensajeDefault?: string
    ) => Promise<void>;
}

/* ========================================================================== */
/*                                 CONSTANTES                                 */
/* ========================================================================== */

const DURACION_TOAST = 3000;  // ms visible
const DURACION_ANIMACION = 300; // ms de entrada/salida (igual a duration-300)

const ESTILOS: Record<TipoFeedback, { Icono: IconType; borde: string; color: string; fondo: string }> = {
    success: { Icono: BsCheckCircleFill,         borde: "border-l-green-500",  color: "text-green-500",  fondo: "bg-green-50" },
    warning: { Icono: BsExclamationTriangleFill, borde: "border-l-orange-400", color: "text-orange-400", fondo: "bg-orange-50" },
    error:   { Icono: BsXCircleFill,             borde: "border-l-[#E63946]",  color: "text-[#E63946]",  fondo: "bg-[#E63946]/10" },
    info:    { Icono: BsInfoCircleFill,          borde: "border-l-sky-500",    color: "text-sky-500",    fondo: "bg-sky-50" },
};

const FeedbackContext = createContext<FeedbackContextType | undefined>(
    undefined
);

/* ========================================================================== */
/*                                  PROVIDER                                  */
/* ========================================================================== */

export const FeedbackProvider = ({children}: {children: ReactNode}) => {
    // Toast y modal van por separado: el temporizador de un toast
    // ya no puede cerrar un modal que se abrió después.
    const [toastActual, setToastActual] = useState<(Feedback & { id: number }) | null>(null);
    const [toastVisible, setToastVisible] = useState(false);
    const [modalActual, setModalActual] = useState<Feedback | null>(null);

    const temporizadores = useRef<number[]>([]);
    const contador = useRef(0);

    const limpiarTemporizadores = () => {
        temporizadores.current.forEach(clearTimeout);
        temporizadores.current = [];
    };

    useEffect(() => limpiarTemporizadores, []);

    /* ------------------------------- Toast ------------------------------- */

    const cerrarToast = () => {
        limpiarTemporizadores();
        setToastVisible(false); // sale hacia la derecha
        temporizadores.current.push(
            window.setTimeout(() => setToastActual(null), DURACION_ANIMACION)
        );
    };

    const mostrarToast = (nuevo: Feedback, autoCerrar: boolean) => {
        limpiarTemporizadores();
        // id nuevo: el toast se vuelve a montar y entra desde la derecha
        setToastActual({ ...nuevo, id: ++contador.current });
        setToastVisible(false);

        // Doble frame: primero se pinta afuera, después se desliza adentro
        requestAnimationFrame(() =>
            requestAnimationFrame(() => setToastVisible(true))
        );

        if (autoCerrar) {
            temporizadores.current.push(
                window.setTimeout(cerrarToast, DURACION_TOAST)
            );
        }
    };

    /* ------------------------------ API pública ------------------------------ */

    const mostrarFeedback = (nuevoFeedback: Feedback) => {
        if (nuevoFeedback.titulo) setModalActual(nuevoFeedback);
        else mostrarToast(nuevoFeedback, false);
    };

    const cerrarFeedback = () => {
        setModalActual(null);
        if (toastActual) cerrarToast();
    };

    const toast = (
        mensaje: string,
        tipo: TipoFeedback = "info"
    ) => {
        mostrarToast({ tipo, mensaje }, true);
    };

    const modal = (
        mensaje: string,
        titulo = "Atención",
        tipo: TipoFeedback = "error"
    ) => {
        setModalActual({
            tipo,
            titulo,
            mensaje
        });
    };

    const manejarError = async (
        res: Response,
        mensajeDefault = "Ocurrió un error al realizar la operación."
    ) => {
        let mensaje = mensajeDefault;

        try {
            const error = await res.json();

            if (typeof error.detail === "string") {
                mensaje = error.detail;
            }
        } catch {
            // Si la respuesta no contiene JSON,
            // usamos el mensaje por defecto.
        }

        modal(mensaje, "Error");
    };

    // Escape cierra el modal
    useEffect(() => {
        if (!modalActual) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                setModalActual(null);
            }
        };

        document.addEventListener("keydown", onKeyDown, true);
        return () => document.removeEventListener("keydown", onKeyDown, true);
    }, [modalActual]);

    /* -------------------------------- Render -------------------------------- */

    const estiloToast = toastActual ? ESTILOS[toastActual.tipo] : null;
    const estiloModal = modalActual ? ESTILOS[modalActual.tipo] : null;

    return (
        <FeedbackContext.Provider
            value={{
                mostrarFeedback,
                cerrarFeedback,
                toast,
                modal,
                manejarError
            }}
        >
            {children}

            {/* TOAST: arriba a la derecha, entra y sale por la derecha */}
            {toastActual && estiloToast && (
                <div
                    key={toastActual.id}
                    role={toastActual.tipo === "error" ? "alert" : "status"}
                    aria-live={toastActual.tipo === "error" ? "assertive" : "polite"}
                    className={`fixed right-4 top-[15vh] z-[70] flex w-[calc(100vw-2rem)] max-w-sm items-start gap-3 rounded-2xl border border-l-4 border-gray-100 bg-white px-4 py-3 shadow-lg transition-all duration-300 ease-out ${estiloToast.borde} ${
                        toastVisible
                            ? "translate-x-0 opacity-100"
                            : "translate-x-[calc(100%+1rem)] opacity-0"
                    }`}
                >
                    <estiloToast.Icono
                        className={`mt-0.5 shrink-0 text-base ${estiloToast.color}`}
                        aria-hidden="true"
                    />
                    <p className="text-sm font-medium text-[#1E1E24]">
                        {toastActual.mensaje}
                    </p>
                </div>
            )}

            {/* MODAL */}
            {modalActual && estiloModal && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/40 backdrop-blur-xs"
                        aria-hidden="true"
                    />

                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="feedback-titulo"
                        aria-describedby="feedback-mensaje"
                        className="relative flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl border border-gray-100 bg-white p-6 text-center shadow-xl"
                    >
                        <div className={`flex h-16 w-16 items-center justify-center rounded-full ${estiloModal.fondo}`}>
                            <estiloModal.Icono
                                className={`text-4xl ${estiloModal.color}`}
                                aria-hidden="true"
                            />
                        </div>

                        <h2
                            id="feedback-titulo"
                            className="text-base font-black tracking-tight text-[#1E1E24]"
                        >
                            {modalActual.titulo}
                        </h2>

                        <p id="feedback-mensaje" className="text-sm text-gray-500">
                            {modalActual.mensaje}
                        </p>

                        <button
                            type="button"
                            autoFocus
                            onClick={() => setModalActual(null)}
                            className="mt-2 rounded-full bg-[#1E1E24] px-6 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#32323c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2"
                        >
                            Aceptar
                        </button>
                    </div>
                </div>
            )}
        </FeedbackContext.Provider>
    );
};

export const useFeedback = () => {
    const context = useContext(FeedbackContext);

    if (!context) {
        throw new Error(
            "useFeedback debe utilizarse dentro de un FeedbackProvider"
        );
    }

    return context;
};