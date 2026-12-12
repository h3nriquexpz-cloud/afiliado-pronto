import { cn } from "@/lib/cn";

const PASSOS = ["Personagem", "Produto", "Roteiro"];

export function BarraPassos({ atual }: { atual: number }) {
  return (
    <div className="space-y-2" aria-label={`Passo ${atual + 1} de 3`}>
      <div className="h-2 rounded-full bg-borda overflow-hidden">
        <div className="h-full bg-primaria transition-all" style={{ width: `${((atual + 1) / 3) * 100}%` }} />
      </div>
      <ol className="grid grid-cols-3 text-label">
        {PASSOS.map((p, i) => (
          <li key={p} className={cn(i === 1 && "text-center", i === 2 && "text-right", i <= atual ? "text-primaria" : "text-texto-sec")}>
            {i + 1}. {p}
          </li>
        ))}
      </ol>
    </div>
  );
}
