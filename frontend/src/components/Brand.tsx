import { Hexagon } from "lucide-react";

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`flex items-center gap-2 font-bold text-xl ${inverse ? "text-white" : "text-slate-950"}`}>
      <span className="relative grid size-9 place-items-center rounded-xl bg-amber-400 text-slate-950 shadow-sm">
        <Hexagon size={21} strokeWidth={2.5} />
        <span className="absolute text-[10px] font-black">B</span>
      </span>
      BeePay
    </div>
  );
}

