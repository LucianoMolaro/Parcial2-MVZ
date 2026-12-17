import { BsChevronLeft, BsChevronRight } from "react-icons/bs";

interface PaginacionProps {
  pagina: number;                       // página actual (empieza en 1)
  totalPaginas: number;
  onCambiar: (pagina: number) => void;
  visibles?: number;                    // cuántos números se ven a la vez (impar)
}

// Medidas de cada número, en rem: tienen que coincidir con w-8 y gap-1
const ANCHO_BOTON = 2;
const SEPARACION = 0.25;
const PASO = ANCHO_BOTON + SEPARACION;

const claseFlecha =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:border-[#FFB703] hover:text-[#1E1E24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500";

export default function Paginacion({ pagina, totalPaginas, onCambiar, visibles = 5 }: PaginacionProps) {
  if (totalPaginas <= 1) return null;

  const centro = Math.floor(visibles / 2);
  const anchoVentana = visibles * PASO - SEPARACION;
  // Corre la tira de números para que la página actual quede siempre en el centro
  const desplazamiento = (centro - (pagina - 1)) * PASO;

  const ir = (nueva: number) => {
    if (nueva >= 1 && nueva <= totalPaginas && nueva !== pagina) onCambiar(nueva);
  };

  return (
    <nav aria-label="Paginación" className="flex items-center justify-center gap-2 mt-4">
      <button
        type="button"
        onClick={() => ir(pagina - 1)}
        disabled={pagina <= 1}
        aria-label="Página anterior"
        className={claseFlecha}
      >
        <BsChevronLeft className="h-3 w-3" />
      </button>

      {/* Ventana: los bordes se desvanecen */}
      <div
        className="overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)]"
        style={{ width: `${anchoVentana}rem` }}
      >
        <div
          className="flex gap-1 transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${desplazamiento}rem)` }}
        >
          {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((numero) => {
            const actual = numero === pagina;
            const visible = Math.abs(numero - pagina) <= centro;

            return (
              <button
                key={numero}
                type="button"
                onClick={() => ir(numero)}
                tabIndex={visible ? 0 : -1}
                aria-hidden={visible ? undefined : true}
                aria-label={`Página ${numero}`}
                aria-current={actual ? "page" : undefined}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] ${
                  actual
                    ? "scale-110 bg-[#E63946] text-white shadow-xs"
                    : "text-gray-500 hover:bg-white hover:text-[#1E1E24] hover:shadow-xs"
                }`}
              >
                {numero}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => ir(pagina + 1)}
        disabled={pagina >= totalPaginas}
        aria-label="Página siguiente"
        className={claseFlecha}
      >
        <BsChevronRight className="h-3 w-3" />
      </button>
    </nav>
  );
}