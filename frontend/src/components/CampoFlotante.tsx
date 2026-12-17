interface CampoFlotanteProps {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  error?: string;
  tipo?: "text" | "number";
  step?: string;
  min?: number;
  multilinea?: boolean;
  className?: string;
  claseInput?: string;
  sinMensaje?: boolean;
}

export default function CampoFlotante({
  id,
  label,
  value,
  onChange,
  error,
  tipo = "text",
  step,
  min,
  multilinea = false,
  className = "",
  claseInput = "rounded-full py-1.5",
  sinMensaje = false,
}: CampoFlotanteProps) {
  const idError = `${id}-error`;

  const claseCampo = `peer w-full border bg-[#FAFAFA] px-3 text-sm font-medium text-[#1E1E24] transition-colors focus:outline-none ${
    error ? "border-red-300 focus:border-red-400" : "border-gray-100 focus:border-[#FFB703]"
  }`;

  // Por defecto el label está arriba (sobre el borde); cuando el campo está vacío
  // y sin foco baja al centro como si fuera un placeholder.
  const claseLabel = [
    "pointer-events-none absolute left-2.5 -translate-y-1/2 rounded transition-all duration-150",
    "top-0 bg-white text-xs",
    multilinea ? "peer-placeholder-shown:top-4" : "peer-placeholder-shown:top-1/2",
    "peer-placeholder-shown:bg-transparent peer-placeholder-shown:text-xs",
    "peer-focus:top-0 peer-focus:bg-white peer-focus:text-xs",
    error ? "text-red-400" : "text-gray-400 peer-focus:text-[#FFB703]",
  ].join(" ");

  const propsComunes = {
    id,
    value,
    placeholder: " ", // necesario para :placeholder-shown
    "aria-invalid": !!error,
    "aria-describedby": error ? idError : undefined,
  };

  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <div className="relative">
        {multilinea ? (
          <textarea
            {...propsComunes}
            rows={3}
            onChange={(e) => onChange(e.target.value)}
            className={`${claseCampo} resize-none rounded-2xl py-2 leading-normal`}
          />
        ) : (
          <input
            {...propsComunes}
            type={tipo}
            step={step}
            min={min}
            onChange={(e) => onChange(e.target.value)}
            className={`${claseCampo} ${claseInput}`}
          />
        )}
        <label htmlFor={id} className={claseLabel}>
          {label}
        </label>
      </div>

      {error && !sinMensaje && (
        <span id={idError} className="px-3 text-xs text-red-500">
          {error}
        </span>
      )}
    </div>
  );
}