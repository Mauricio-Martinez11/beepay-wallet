import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Clock3, Eye, EyeOff, LogOut, Send, WalletCards, X } from "lucide-react";
import { api, getErrorMessage } from "../api/client";
import { Brand } from "../components/Brand";
import { useAuth } from "../context/AuthContext";

type Profile = { id: string; name: string; email: string; balance_cents: number };
type Movement = {
  id: string; amount_cents: number; description: string | null; created_at: string;
  type: "sent" | "received"; counterpart_name: string; counterpart_email: string;
};

const money = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeStyle: "short" });

export function DashboardPage() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ recipientEmail: "", amount: "", description: "" });
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [showBalance, setShowBalance] = useState(true);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [profileResponse, historyResponse] = await Promise.all([
        api.get("/me"), api.get("/transfers"),
      ]);
      setProfile(profileResponse.data);
      setMovements(historyResponse.data);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function transfer(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    setSending(true);
    try {
      const amount = Number(form.amount);
      await api.post("/transfers", { ...form, amount });
      setModal(false);
      setForm({ recipientEmail: "", amount: "", description: "" });
      setSuccess(`Transferiste Bs ${money.format(amount)} correctamente.`);
      await load();
      window.setTimeout(() => setSuccess(""), 4000);
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f3] text-slate-950">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
          <Brand />
          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{profile?.name ?? user?.name}</p>
              <p className="text-xs text-slate-500">{profile?.email ?? user?.email}</p>
            </div>
            <button onClick={signOut} title="Cerrar sesión" className="icon-btn"><LogOut size={18} /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Tu billetera</h1>
          </div>
          <button onClick={() => { setFormError(""); setModal(true); }} className="primary-btn">
            <Send size={17} /> Enviar dinero
          </button>
        </div>

        {loadError && (
          <div role="alert" className="mb-6 flex items-center justify-between rounded-2xl bg-red-50 p-4 text-sm text-red-700">
            {loadError}<button onClick={() => void load()} className="font-semibold">Reintentar</button>
          </div>
        )}
        {success && <div role="status" className="mb-6 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-700">{success}</div>}

        <section className="balance-card relative overflow-hidden rounded-[1.75rem] bg-slate-950 p-8 text-white">
          <div className="absolute -right-16 -top-20 size-72 rounded-full bg-amber-400/20 blur-2xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm text-slate-400"><WalletCards size={17} /> Saldo disponible</p>
              {loading ? <div className="mt-5 h-12 w-52 animate-pulse rounded-xl bg-white/10" /> : (
                <div className="mt-4 flex items-center gap-4">
                  <p className={`text-5xl font-semibold tracking-tight transition ${showBalance ? "" : "select-none blur-md"}`}>
                    Bs {money.format((profile?.balance_cents ?? 0) / 100)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowBalance((visible) => !visible)}
                    aria-label={showBalance ? "Ocultar saldo" : "Mostrar saldo"}
                    title={showBalance ? "Ocultar saldo" : "Mostrar saldo"}
                    className="relative z-10 grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    {showBalance ? <Eye size={20} /> : <EyeOff size={20} />}
                  </button>
                </div>
              )}
              <p className="mt-4 text-sm text-slate-400">Disponible para transferencias</p>
            </div>
            <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">Cuenta activa</span>
          </div>
        </section>

        <section className="mt-8 rounded-[1.75rem] border border-slate-200 bg-white p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Movimientos recientes</h2>
              <p className="mt-1 text-sm text-slate-500">Todo lo que entró y salió de tu cuenta.</p>
            </div>
            <Clock3 className="text-slate-400" size={21} />
          </div>
          {loading ? (
            <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
          ) : movements.length === 0 ? (
            <div className="grid min-h-48 place-items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-center">
              <div><span className="mx-auto grid size-12 place-items-center rounded-full bg-amber-100 text-amber-700"><ArrowRight size={20} /></span>
              <p className="mt-3 font-medium">Todavía no hay movimientos</p><p className="mt-1 text-sm text-slate-500">Tu primera transferencia aparecerá acá.</p></div>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {movements.map((movement) => {
                const sent = movement.type === "sent";
                return (
                  <li key={movement.id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${sent ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                      {sent ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{movement.counterpart_name}</p>
                      <p className="truncate text-sm text-slate-500">{sent ? "Enviado" : "Recibido"} · {movement.description || movement.counterpart_email}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${sent ? "text-slate-950" : "text-emerald-600"}`}>{sent ? "−" : "+"} Bs {money.format(movement.amount_cents / 100)}</p>
                      <p className="mt-1 text-xs text-slate-400">{date.format(new Date(movement.created_at))}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      {modal && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && setModal(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="transfer-title" className="w-full max-w-lg rounded-[1.75rem] bg-white p-7 shadow-2xl">
            <div className="flex items-center justify-between">
              <div><p className="text-xs font-semibold text-amber-600">NUEVA TRANSFERENCIA</p><h2 id="transfer-title" className="mt-1 text-2xl font-semibold">Enviar dinero</h2></div>
              <button onClick={() => setModal(false)} className="icon-btn"><X size={19} /></button>
            </div>
            <form className="mt-7 space-y-5" onSubmit={transfer}>
              <label className="block text-sm font-medium text-slate-700">Email del destinatario
                <input className="field" required type="email" autoFocus value={form.recipientEmail}
                  onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })} placeholder="persona@email.com" />
              </label>
              <label className="block text-sm font-medium text-slate-700">Monto
                <span className="relative block"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-slate-500">Bs</span>
                  <input className="field pl-11" required type="number" min="0.01" step="0.01" value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0,00" /></span>
              </label>
              <label className="block text-sm font-medium text-slate-700">Descripción <span className="font-normal text-slate-400">(opcional)</span>
                <input className="field" maxLength={200} value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ej. Almuerzo del viernes" />
              </label>
              {formError && <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</div>}
              <button className="primary-btn w-full" disabled={sending}>{sending ? "Enviando…" : "Confirmar transferencia"}{!sending && <ArrowRight size={18} />}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
