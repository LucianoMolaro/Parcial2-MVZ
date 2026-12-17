import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { BsCheck, BsChevronDown } from "react-icons/bs";

export interface OpcionSelect {
  valor: string | number;
  texto: string;
  deshabilitada?: boolean;
}

interface CampoSelectFlotanteProps {
  id: string;
  label: string;
  value: string | number;
  onChange: (valor: string) => void;
  opciones: OpcionSelect[];
  error?: string;
  disabled?: boolean;
  className?: string;
  claseInput?: string;
  sinMensaje?: boolean;
}

const ALTO_LISTA = 208; // px, igual a max-h-52

export default function CampoSelectFlotante({
  id,
  label,
  value,
  onChange,
  opciones,
  error,
  disabled = false,
  className = "",
  claseInput = "rounded-full py-1.5",
  sinMensaje = false,
}: CampoSelectFlotanteProps) {
  const idError = `${id}-error`;
  const idLista = `${id}-lista`;

  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1); // opción resaltada con teclado/mouse
  const [haciaArriba, setHaciaArriba] = useState(false);

  const contenedorRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);

  const indiceSeleccionado = opciones.findIndex((o) => String(o.valor) === String(value));
  const seleccionada = indiceSeleccionado >= 0 ? opciones[indiceSeleccionado] : undefined;
  const vacio = !seleccionada;

  /* ------------------------------ Helpers ------------------------------ */

  // Busca la siguiente opción habilitada en la dirección indicada (da la vuelta)
  const siguienteHabilitada = (desde: number, paso: 1 | -1) => {
    const n = opciones.length;
    if (n === 0) return -1;
    const base = desde === -1 ? (paso === 1 ? -1 : n) : desde;

    for (let i = 1; i <= n; i++) {
      const indice = (((base + paso * i) % n) + n) % n;
      if (!opciones[indice].deshabilitada) return indice;
    }
    return -1;
  };

  const abrir = () => {
    if (disabled || opciones.length === 0) return;

    // Si no hay lugar abajo en la pantalla, la lista se abre hacia arriba
    const rect = contenedorRef.current?.getBoundingClientRect();
    if (rect) {
      const espacioAbajo = window.innerHeight - rect.bottom;
      setHaciaArriba(espacioAbajo < ALTO_LISTA && rect.top > espacioAbajo);
    }

    setActivo(
      indiceSeleccionado >= 0 && !opciones[indiceSeleccionado].deshabilitada
        ? indiceSeleccionado
        : siguienteHabilitada(-1, 1)
    );
    setAbierto(true);
  };

  const cerrar = () => {
    setAbierto(false);
    setActivo(-1);
  };

  const seleccionar = (indice: number) => {
    const opcion = opciones[indice];
    if (!opcion || opcion.deshabilitada) return;
    onChange(String(opcion.valor));
    cerrar();
    botonRef.current?.focus();
  };

  /* ------------------------------ Efectos ------------------------------ */

  // Cerrar al hacer clic afuera
  useEffect(() => {
    if (!abierto) return;

    const onMouseDown = (e: MouseEvent) => {
      if (!contenedorRef.current?.contains(e.target as Node)) cerrar();
    };

    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [abierto]);

  // Mantener visible la opción resaltada al moverse con el teclado
  useEffect(() => {
    if (!abierto || activo < 0) return;
    listaRef.current
      ?.querySelector<HTMLElement>(`[data-indice="${activo}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [abierto, activo]);

  /* ------------------------------ Teclado ------------------------------ */

  const manejarTeclado = (e: KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        if (!abierto) abrir();
        else setActivo((prev) => siguienteHabilitada(prev, e.key === "ArrowDown" ? 1 : -1));
        break;
      }
      case "Home":
      case "End": {
        if (!abierto) return;
        e.preventDefault();
        setActivo(e.key === "Home" ? siguienteHabilitada(-1, 1) : siguienteHabilitada(-1, -1));
        break;
      }
      case "Enter":
      case " ": {
        e.preventDefault();
        if (abierto && activo >= 0) seleccionar(activo);
        else if (abierto) cerrar();
        else abrir();
        break;
      }
      case "Escape": {
        if (!abierto) return;
        e.preventDefault();
        e.stopPropagation(); // que no cierre también el modal que lo contiene
        cerrar();
        break;
      }
      case "Tab": {
        if (abierto) cerrar();
        break;
      }
      default: {
        // Escribir una letra salta a la primera opción que empieza con ella
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
        const letra = e.key.toLowerCase();
        const desde = abierto ? activo : indiceSeleccionado;
        const n = opciones.length;

        for (let i = 1; i <= n; i++) {
          const indice = (((desde + i) % n) + n) % n;
          const opcion = opciones[indice];
          if (!opcion.deshabilitada && opcion.texto.toLowerCase().startsWith(letra)) {
            if (abierto) setActivo(indice);
            else onChange(String(opcion.valor));
            break;
          }
        }
      }
    }
  };

  /* ------------------------------- Clases ------------------------------- */

  const claseCampo = `peer flex w-full items-center border bg-[#FAFAFA] pl-3 pr-8 text-left text-sm font-medium text-[#1E1E24] transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
    error
      ? "border-red-300 focus:border-red-400"
      : `${abierto ? "border-[#FFB703]" : "border-gray-100"} focus:border-[#FFB703]`
  }`;

  const claseLabel = [
    "pointer-events-none absolute left-2.5 -translate-y-1/2 rounded px-1 text-xs transition-all duration-150",
    vacio && !abierto ? "top-1/2 bg-transparent" : "top-0 bg-white",
    "peer-focus:top-0 peer-focus:bg-white",
    error ? "text-red-400" : `peer-focus:text-[#FFB703] ${abierto ? "text-[#FFB703]" : "text-gray-400"}`,
  ].join(" ");

  const claseFlecha = [
    "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs transition-all duration-200",
    abierto ? "rotate-180" : "",
    error ? "text-red-400" : `peer-focus:text-[#FFB703] ${abierto ? "text-[#FFB703]" : "text-gray-400"}`,
  ].join(" ");

  /* ------------------------------- Render ------------------------------- */

  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <div ref={contenedorRef} className="relative">
        <button
          ref={botonRef}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={abierto}
          aria-controls={idLista}
          aria-activedescendant={abierto && activo >= 0 ? `${id}-opcion-${activo}` : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? idError : undefined}
          disabled={disabled}
          onClick={() => (abierto ? cerrar() : abrir())}
          onKeyDown={manejarTeclado}
          className={`${claseCampo} ${claseInput}`}
        >
          {/*   mantiene la altura cuando no hay nada seleccionado */}
          <span className="block min-w-0 truncate">{seleccionada?.texto ?? " "}</span>
        </button>

        <label htmlFor={id} className={claseLabel}>
          {label}
        </label>

        <BsChevronDown aria-hidden="true" className={claseFlecha} />

        {/* Lista de opciones */}
        {abierto && (
          <ul
            ref={listaRef}
            id={idLista}
            role="listbox"
            aria-labelledby={id}
            className={`absolute z-50 max-h-52 w-full overflow-y-auto rounded-2xl border border-gray-100 bg-white p-1 shadow-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            haciaArriba ? "bottom-full mb-1" : "top-full mt-1"
            }`}
          >
            {opciones.map((opcion, indice) => {
              const esSeleccionada = indice === indiceSeleccionado;
              const esActiva = indice === activo;

              return (
                <li
                  key={opcion.valor}
                  id={`${id}-opcion-${indice}`}
                  data-indice={indice}
                  role="option"
                  aria-selected={esSeleccionada}
                  aria-disabled={opcion.deshabilitada || undefined}
                  // mousedown con preventDefault: el foco se queda en el botón
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => seleccionar(indice)}
                  onMouseEnter={() => !opcion.deshabilitada && setActivo(indice)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-full px-3 py-1.5 text-sm transition-colors ${
                    opcion.deshabilitada
                      ? "cursor-not-allowed text-gray-300"
                      : esActiva
                        ? "bg-[#FAFAFA] text-[#1E1E24]"
                        : "text-[#1E1E24]"
                  } ${esActiva && !opcion.deshabilitada ? "ring-1 ring-inset ring-gray-100" : ""} ${
                    esSeleccionada ? "font-semibold" : "font-medium"
                  }`}
                >
                  <span className="min-w-0 truncate">{opcion.texto}</span>
                  {esSeleccionada && <BsCheck className="shrink-0 text-base text-[#FFB703]" />}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {error && !sinMensaje && (
        <span id={idError} className="px-3 text-xs text-red-500">
          {error}
        </span>
      )}
    </div>
  );
}