export type Papel = "admin" | "cliente";

export interface Plano {
  id: string;
  nome: string;
  descricao: string | null;
  preco_centavos: number;
  creditos_mensais: number;
  ativo: boolean;
  criado_em: string;
}

export interface Profile {
  id: string;
  nome: string | null;
  email: string | null;
  papel: Papel;
  plano_id: string | null;
  creditos: number;
  sugestao_semanal: boolean;
  plano_renova_em: string | null;
  criado_em: string;
}

export interface Personagem {
  id: string;
  user_id: string;
  nome: string;
  descricao: string | null;
  prompt_imagem: string | null;
  imagem_base_url: string | null;
  imagens_versoes: string[];
  aprovado: boolean;
  cenario: string | null;
  estilo_voz: string | null;
  idioma: string;
  ativo: boolean;
  padrao: boolean;
  criado_em: string;
}

export type Tendencia = "subindo" | "estavel" | "caindo";

export interface Produto {
  id: string;
  criado_por: string | null;
  publico: boolean;
  nome: string;
  foto_url: string | null;
  link_url: string | null;
  categoria: string | null;
  preco_centavos: number | null;
  comissao_percent: number | null;
  comissao_estimada_centavos: number | null;
  vendidos: number | null;
  nota: number | null;
  avaliacoes: number | null;
  tendencia: Tendencia | null;
  alerta_risco: string | null;
  promo_fim: string | null;
  status: "ativo" | "arquivado";
  atualizado_em: string;
  criado_em: string;
}

export type StatusProjeto = "rascunho" | "roteiro_pronto" | "gerando" | "pronto" | "erro";
export type StatusCena = "pendente" | "gerando" | "pronta" | "erro";

export type BlocoRoteiro = "gancho" | "demonstracao" | "diferenciais" | "urgencia" | "chamada_final";

export interface CenaRoteiro {
  ordem: number;
  blocos: BlocoRoteiro[];
  fala: string;
  prompt_visual: string;
}

export interface Roteiro {
  cenas: CenaRoteiro[];
  legenda: string;
  hashtags: string[];
}

export interface ProjetoVideo {
  id: string;
  user_id: string;
  personagem_id: string;
  produto_id: string;
  titulo: string | null;
  status: StatusProjeto;
  roteiro: Roteiro | null;
  legenda: string | null;
  hashtags: string | null;
  rotulo_ia: boolean;
  custo_creditos: number;
  roteiro_origem_id: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface CenaVideo {
  id: string;
  projeto_id: string;
  ordem: number;
  bloco: string | null;
  fala: string | null;
  prompt_visual: string | null;
  duracao_seg: number;
  status: StatusCena;
  video_url: string | null;
  provedor_job_id: string | null;
  custo_creditos: number;
  custo_provedor_centavos: number;
  criado_em: string;
}

export type TipoAlerta =
  | "produto_em_alta"
  | "promo_acabando"
  | "video_pronto"
  | "creditos_baixos"
  | "sugestao_semanal";

export interface Alerta {
  id: string;
  user_id: string;
  tipo: TipoAlerta;
  produto_id: string | null;
  projeto_id: string | null;
  mensagem: string;
  lido: boolean;
  criado_em: string;
}

export interface MovimentoCredito {
  id: string;
  user_id: string;
  tipo: "compra" | "mensalidade" | "uso" | "estorno" | "ajuste";
  quantidade: number;
  projeto_id: string | null;
  descricao: string | null;
  criado_em: string;
}

export interface Pagamento {
  id: string;
  user_id: string;
  provedor: string;
  referencia_externa: string | null;
  valor_centavos: number;
  status: "pendente" | "pago" | "falhou" | "estornado";
  tipo: "creditos" | "plano";
  plano_id: string | null;
  creditos: number;
  criado_em: string;
}
