import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../api/client";
import { Brand } from "../components/Brand";
import { useAuth } from "../context/AuthContext";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      signIn(data.token, data.user);
      navigate("/dashboard");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f4] p-4 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden rounded-[2rem] border border-amber-100/70 bg-white shadow-[0_30px_80px_rgba(15,23,42,.16),0_10px_32px_rgba(245,158,11,.12)] lg:grid-cols-[.9fr_1.1fr]">
        <section className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-20 top-28 size-80 rounded-full bg-amber-400/15 blur-3xl" />
          <Brand inverse />
          <div className="absolute inset-x-12 top-1/2 -translate-y-1/2 text-center">
            <h1 className="mx-auto max-w-md text-5xl font-semibold leading-[1.05] tracking-tight">
              Tu billetera digital.
            </h1>
            <p className="mx-auto mt-6 max-w-sm text-base leading-7 text-slate-400">
              Consultá tu saldo y enviá dinero a otros usuarios.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-16">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden"><Brand /></div>
            <p className="text-sm font-semibold text-amber-600">BIENVENIDO A BEEPAY</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
              {isRegister ? "Creá tu cuenta" : "Iniciá sesión"}
            </h2>
            <p className="mt-3 text-slate-500">
              {isRegister ? "Completá tus datos para registrarte." : "Ingresá tus datos para continuar."}
            </p>

            <form className="mt-9 space-y-5" onSubmit={submit}>
              {isRegister && (
                <label className="block text-sm font-medium text-slate-700">
                  Nombre completo
                  <input className="field" required minLength={2} autoComplete="name"
                    value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ej. Ana Flores" />
                </label>
              )}
              <label className="block text-sm font-medium text-slate-700">
                Correo electrónico
                <input className="field" required type="email" autoComplete="email"
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="tu@email.com" />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Contraseña
                <span className="relative block">
                  <input className="field pr-12" required minLength={8}
                    type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"}
                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Mínimo 8 caracteres" />
                  <button type="button" aria-label="Mostrar contraseña"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </span>
              </label>
              {error && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <button className="primary-btn w-full" disabled={loading}>
                {loading ? "Procesando…" : isRegister ? "Crear mi cuenta" : "Iniciar sesión"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>
            <p className="mt-7 text-center text-sm text-slate-500">
              {isRegister ? "¿Ya tenés una cuenta?" : "¿Todavía no tenés cuenta?"}{" "}
              <Link className="font-semibold text-slate-950 hover:text-amber-600" to={isRegister ? "/login" : "/registro"}>
                {isRegister ? "Iniciá sesión" : "Registrate gratis"}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
