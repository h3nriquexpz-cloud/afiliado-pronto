import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { exigirAdmin } from "@/lib/supabase/server";
import { AbasAdmin } from "@/components/admin/abas";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await exigirAdmin();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-superficie border-b border-borda">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-4">
          <Link href="/inicio" className="inline-flex items-center gap-1 text-label text-texto-sec">
            <ArrowLeft className="h-4 w-4" /> App
          </Link>
          <span className="font-bold">Painel admin</span>
        </div>
        <div className="mx-auto max-w-6xl px-4">
          <AbasAdmin />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">{children}</main>
    </div>
  );
}
