import Link from "next/link";
import { SaldoCreditos } from "./saldo-creditos";
import { SinoAlertas } from "./sino-alertas";

export function Logo() {
  return (
    <Link href="/inicio" className="flex items-center gap-2 font-bold text-texto">
      <span className="h-8 w-8 rounded-xl bg-primaria text-white grid place-items-center text-sm">AP</span>
      <span className="hidden min-[380px]:inline">Afiliado Pronto</span>
    </Link>
  );
}

export function BarraTopo({ userId, creditos, naoLidos }: { userId: string; creditos: number; naoLidos: number }) {
  return (
    <header className="sticky top-0 z-30 bg-fundo/90 backdrop-blur border-b border-borda">
      <div className="mx-auto max-w-screen-sm flex items-center justify-between gap-2 px-4 h-14">
        <Logo />
        <div className="flex items-center gap-1">
          <SaldoCreditos userId={userId} inicial={creditos} />
          <SinoAlertas userId={userId} naoLidos={naoLidos} />
        </div>
      </div>
    </header>
  );
}
