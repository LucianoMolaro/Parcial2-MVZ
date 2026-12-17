import { useState } from "react";
import type { FormEvent, InputHTMLAttributes, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { BsEyeFill, BsEyeSlashFill, BsLockFill, BsPersonFill } from "react-icons/bs";
import { useAuthUser } from "../context/AuthContext";
import { UsuarioLogin } from "../models/Usuario";

type CampoError = "username" | "password";
type Errores = Partial<Record<CampoError, string>>;

function validarLogin(datos: UsuarioLogin): Errores {
  const errores: Errores = {};
  if (!datos.username.trim()) errores.username = "Ingresá tu usuario";
  if (!datos.password) errores.password = "Ingresá tu contraseña";
  return errores;
}

export default function PaginaLogin() {
  const { login } = useAuthUser();
  const navigate = useNavigate();

  const [loginData, setLoginData] = useState<UsuarioLogin>({
    username: "",
    password: "",
  });
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [cargando, setCargando] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  const actualizarCampo = (campo: CampoError, valor: string) => {
    setLoginData((prev) => ({ ...prev, [campo]: valor }));
    setErrores((prev) => (prev[campo] ? { ...prev, [campo]: undefined } : prev));
    setErrorGeneral("");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cargando) return;

    // El usuario sin espacios extremos (el autocompletado del celular suele agregar uno).
    // La contraseña NO se toca.
    const datos: UsuarioLogin = { ...loginData, username: loginData.username.trim() };

    const erroresEncontrados = validarLogin(datos);
    setErrores(erroresEncontrados);

    if (Object.keys(erroresEncontrados).length > 0) {
      document.getElementById(erroresEncontrados.username ? "username" : "password")?.focus();
      return;
    }

    setCargando(true);
    setErrorGeneral("");

    try {
      await login(datos);
      // Si tu login no redirige por su cuenta, navegá acá. Ej: navigate("/");
    } catch {
      // Mensaje genérico: no se revela si falló el usuario o la contraseña
      setErrorGeneral("Usuario o contraseña incorrectos");
      document.getElementById("password")?.focus();
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-3 sm:p-6 lg:p-8 font-sans antialiased">

      {/* --- TARJETA DE LOGIN SUTIL --- */}
      <div className="w-full max-w-sm bg-white rounded-2xl border border-gray-100/80 shadow-md p-4 sm:p-8 space-y-6">

        {/* Encabezado / Logo */}
        <div className="text-center space-y-2">
          <h1 className="text-xl font-extrabold text-[#1E1E24] tracking-tight">
            ¡Bienvenido!
          </h1>
        </div>

        {/* Formulario */}
        <form noValidate onSubmit={handleSubmit} className="space-y-3">

          {/* Campo: Usuario */}
          <CampoLogin
            id="username"
            label="Usuario"
            icono={<BsPersonFill />}
            value={loginData.username}
            onChange={(valor) => actualizarCampo("username", valor)}
            error={errores.username}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
          />

          {/* Campo: Contraseña */}
          <CampoLogin
            id="password"
            label="Contraseña"
            type={verPassword ? "text" : "password"}
            icono={<BsLockFill />}
            value={loginData.password}
            onChange={(valor) => actualizarCampo("password", valor)}
            error={errores.password}
            autoComplete="current-password"
            accion={
              <button
                type="button"
                onClick={() => setVerPassword((prev) => !prev)}
                aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={verPassword}
                className="mr-3 shrink-0 text-sm text-gray-400 transition-colors hover:text-[#1E1E24] focus:outline-none focus-visible:text-[#FFB703]"
              >
                {verPassword ? <BsEyeSlashFill /> : <BsEyeFill />}
              </button>
            }
          />

          {/* Error del servidor */}
          {errorGeneral && (
            <div
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-center text-[11px] font-semibold text-red-500"
            >
              {errorGeneral}
            </div>
          )}

          {/* Botones de Acción (Separación sutil con PT) */}
          <div className="space-y-2 pt-3">

            {/* Botón: Ingresar (Principal) */}
            <button
              type="submit"
              disabled={cargando}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-4 py-2.5 text-xs font-extrabold tracking-wider text-white shadow-xs transition-all hover:bg-[#E63946]/90 active:scale-98 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 disabled:active:scale-100"
            >
              {cargando && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
              )}
              {cargando ? "Ingresando..." : "Ingresar"}
            </button>

            {/* Botón: Registrarse (Secundario sutil) */}
            <button
              type="button"
              onClick={() => navigate("/registro")}
              disabled={cargando}
              className="w-full rounded-full border border-gray-200 bg-[#FAFAFA] px-4 py-2.5 text-xs font-bold tracking-wider text-[#1E1E24] transition-all hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB703] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Registrarse
            </button>

          </div>
        </form>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*               CAMPO CON ÍCONO Y PLACEHOLDER QUE SUBE AL BORDE              */
/* ========================================================================== */

interface CampoLoginProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange" | "placeholder"> {
  id: string;
  label: string;
  icono: ReactNode;
  value: string;
  onChange: (valor: string) => void;
  error?: string;
  accion?: ReactNode; // botón opcional a la derecha (ej. ver contraseña)
}

function CampoLogin({ id, label, icono, value, onChange, error, accion, ...resto }: CampoLoginProps) {
  const idError = `${id}-error`;

  // Por defecto el label está sobre el borde; con el campo vacío y sin foco
  // baja al centro como si fuera un placeholder.
  const claseLabel = [
    "pointer-events-none absolute left-1 -top-px -translate-y-1/2 rounded bg-white px-1 text-[10px] font-semibold transition-all duration-150",
    "peer-placeholder-shown:top-1/2 peer-placeholder-shown:bg-transparent peer-placeholder-shown:text-xs peer-placeholder-shown:font-medium",
    "peer-focus:-top-px peer-focus:bg-white peer-focus:text-[10px] peer-focus:font-semibold",
    error ? "text-red-400" : "text-gray-400 peer-focus:text-[#FFB703]",
  ].join(" ");

  return (
    <div className="flex flex-col gap-0.5">
      <div
        className={`flex h-[3em] items-center rounded-full border text-xs font-bold text-[#1E1E24] transition-colors ${
          error ? "border-red-300 focus-within:border-red-400" : "border-gray-200 focus-within:border-[#FFB703]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex w-[2.5em] shrink-0 items-center justify-center text-base ${
            error ? "text-red-400" : ""
          }`}
        >
          {icono}
        </span>

        <div className="relative h-full flex-1">
          <input
            {...resto}
            id={id}
            value={value}
            placeholder=" " // necesario para :placeholder-shown
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? idError : undefined}
            className="peer h-full w-full bg-transparent p-2 outline-none autofill:shadow-[inset_0_0_0_1000px_#fff]"
          />
          <label htmlFor={id} className={claseLabel}>
            {label}
          </label>
        </div>

        {accion}
      </div>

      {error && (
        <span id={idError} className="px-4 text-[10px] font-medium text-red-500">
          {error}
        </span>
      )}
    </div>
  );
}