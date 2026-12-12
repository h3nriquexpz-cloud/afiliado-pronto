"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { criarClienteBrowser } from "@/lib/supabase/client";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, MensagemErro } from "@/components/ui/campos";
import { Card } from "@/components/ui/card";

function traduzirErro(msg: string) {
  if (msg.includes("Invalid login")) return "Email ou senha incorretos.";
  if (msg.includes("already registered")) return "Este email já tem conta. Entre com sua senha.";
  if (msg.includes("Password should be")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (msg.includes("Email not confirmed")) return "Confirme seu email pelo link que enviamos.";
  return "Não foi possível continuar. Tente novamente.";
}

export function FormAuth({ modo }: { modo: "login" | "cadastro" }) {
  const router = useRouter();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const senha = String(f.get("senha"));
    const supabase = criarClienteBrowser();

    if (modo === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) {
        setErro(traduzirErro(error.message));
        setCarregando(false);
        return;
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { data: { nome: String(f.get("nome")).trim() }, emailRedirectTo: `${location.origin}/auth/callback` },
      });
      if (error) {
        setErro(traduzirErro(error.message));
        setCarregando(false);
        return;
      }
      if (!data.session) {
        setAviso("Conta criada! Enviamos um link de confirmação para o seu email.");
        setCarregando(false);
        return;
      }
    }
    router.replace("/inicio");
    router.refresh();
  }

  return (
    <Card className="p-5 space-y-5">
      <h1 className="text-h2">{modo === "login" ? "Entrar" : "Criar conta"}</h1>
      <form onSubmit={enviar} className="space-y-4">
        {modo === "cadastro" && (
          <Campo rotulo="Seu nome" id="nome">
            <Entrada id="nome" name="nome" required autoComplete="name" placeholder="Como quer ser chamado(a)" />
          </Campo>
        )}
        <Campo rotulo="Email" id="email">
          <Entrada id="email" name="email" type="email" required autoComplete="email" inputMode="email" placeholder="voce@email.com" />
        </Campo>
        <Campo rotulo="Senha" id="senha" dica={modo === "cadastro" ? "Pelo menos 6 caracteres" : undefined}>
          <Entrada id="senha" name="senha" type="password" required minLength={6} autoComplete={modo === "login" ? "current-password" : "new-password"} />
        </Campo>
        <MensagemErro>{erro}</MensagemErro>
        {aviso && <p className="rounded-xl bg-sucesso-suave text-sucesso text-sm px-4 py-3">{aviso}</p>}
        <Botao type="submit" tamanho="lg" bloco carregando={carregando}>
          {modo === "login" ? "Entrar" : "Criar conta grátis"}
        </Botao>
      </form>
      <p className="text-center text-sm text-texto-sec">
        {modo === "login" ? (
          <>
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="text-primaria font-semibold">
              Criar conta
            </Link>
          </>
        ) : (
          <>
            Já tem conta?{" "}
            <Link href="/login" className="text-primaria font-semibold">
              Entrar
            </Link>
          </>
        )}
      </p>
    </Card>
  );
}
