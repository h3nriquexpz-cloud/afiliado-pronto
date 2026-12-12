export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh flex flex-col justify-center px-5 py-10">
      <div className="mx-auto w-full max-w-sm space-y-8">
        <div className="text-center space-y-3">
          <span className="mx-auto h-14 w-14 rounded-card bg-primaria text-white grid place-items-center text-xl font-bold">AP</span>
          <div>
            <p className="text-h2">Afiliado Pronto</p>
            <p className="text-texto-sec text-sm">Vídeos de venda com personagem de IA, sem aparecer na câmera.</p>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
