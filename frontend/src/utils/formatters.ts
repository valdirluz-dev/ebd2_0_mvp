import type { Criterio, ItemFrequenciaReal, Pagina, Situacao } from '../api/tipos';

const MESES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const DIAS_SEMANA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/**
 * Formata data de calendário AAAA-MM-DD para dd/MM/aaaa SEM converter fuso horário.
 */
export function formatarDataCalendario(dataIso?: string | null): string {
  if (!dataIso) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
  if (!match) return dataIso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Converte AAAA-MM-DD para dd/mm/aaaa para preenchimento de campo de texto (retorna '' se vazio).
 */
export function formatarIsoParaBr(dataIso?: string | null): string {
  if (!dataIso) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Aplica máscara progressiva dd/mm/aaaa mantendo apenas dígitos (máx. 8 dígitos).
 */
export function formatarMascaraDataBr(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

/**
 * Valida data no formato ISO estrito AAAA-MM-DD (incluindo validade no calendário).
 */
export function ehDataIsoValida(dataIso?: string | null): boolean {
  if (!dataIso) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataIso);
  if (!match) return false;
  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  if (ano < 1900 || ano > 2100 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const dt = new Date(ano, mes - 1, dia);
  return dt.getFullYear() === ano && dt.getMonth() === mes - 1 && dt.getDate() === dia;
}

/**
 * Converte data digitada em dd/mm/aaaa para ISO AAAA-MM-DD. Retorna null se incompleta ou inválida.
 */
export function converterBrParaIso(dataBr: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dataBr.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return ehDataIsoValida(iso) ? iso : null;
}

export function formatarDataCurta(dataIso?: string | null): string {
  if (!dataIso) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
  if (!match) return dataIso;
  return `${match[3]}/${match[2]}`;
}

export function diaSemanaDeData(dataIso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
  if (!match) return '';
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return DIAS_SEMANA_CURTO[dt.getDay()] ?? '';
}

export function formatarDataHoraRecife(isoInstante?: string | null): string {
  if (!isoInstante) return '—';
  const dt = new Date(isoInstante);
  if (Number.isNaN(dt.getTime())) return isoInstante;
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Recife',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

export function formatarMesRotulo(mesIso: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(mesIso);
  if (!match) return mesIso;
  const idx = Number(match[2]) - 1;
  return `${MESES_PT[idx] ?? match[2]} ${match[1]}`;
}

export function deslocarMes(mesIso: string, delta: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(mesIso);
  if (!match) return mesIso;
  const ano = Number(match[1]);
  const mes = Number(match[2]) - 1 + delta;
  const dt = new Date(ano, mes, 1);
  const novoAno = dt.getFullYear();
  const novoMes = String(dt.getMonth() + 1).padStart(2, '0');
  return `${novoAno}-${novoMes}`;
}

export function mesAtualRecife(): string {
  const hoje = dataAtualRecife();
  return hoje.slice(0, 7);
}

export function dataAtualRecife(): string {
  const agora = new Date();
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(agora);
  const ano = partes.find((p) => p.type === 'year')?.value ?? '2026';
  const mes = partes.find((p) => p.type === 'month')?.value ?? '12';
  const dia = partes.find((p) => p.type === 'day')?.value ?? '15';
  return `${ano}-${mes}-${dia}`;
}

export function obterIniciais(nomeOuUsuario?: string | null): string {
  if (!nomeOuUsuario) return '?';
  const limpo = nomeOuUsuario.trim();
  if (!limpo) return '?';
  const partes = limpo.split(/[\s._-]+/).filter(Boolean);
  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase();
  }
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function normalizarPagina<T>(pagina: Pagina<T>): Pagina<T> & { last: boolean } {
  const last =
    typeof pagina.last === 'boolean'
      ? pagina.last
      : pagina.totalPages === 0 || pagina.page + 1 >= pagina.totalPages;
  return { ...pagina, last };
}

export function validarNomeUsuario(valor: string): boolean {
  return /^[A-Za-z0-9._-]{3,30}$/.test(valor);
}

export function validarUrlHttps(valor: string): boolean {
  if (!valor) return true;
  return /^https:\/\/.+/.test(valor) && valor.length <= 500;
}

export function validarUrlHttpOuHttps(valor: string): boolean {
  if (!valor) return true;
  return /^https?:\/\/.+/.test(valor) && valor.length <= 500;
}

export function validarUrlFoto(valor: string): boolean {
  if (!valor) return true;
  return /^https:\/\/.+/.test(valor) && valor.length <= 255;
}

export const ROTULOS_GRUPOS_CRITERIO: Record<string, string> = {
  PRESENCA: 'Presença',
  BIBLIA: 'Bíblia',
  PERGUNTAS: 'Perguntas',
  INTERACAO: 'Interação',
  PONTUALIDADE: 'Pontualidade',
  AULA_MINISTRADA: 'Aula ministrada',
  VISITANTES: 'Visitantes',
};

export function rotuloGrupoCriterio(grupo?: string | null): string {
  if (!grupo) return 'Geral';
  return ROTULOS_GRUPOS_CRITERIO[grupo] ?? grupo;
}

/**
 * Pontualidade é exclusiva (culto 2 ou aula 1).
 * Ao alternar um critério de pontualidade, remove o outro código de pontualidade da lista.
 */
export function alternarCriterioComExclusividade(
  atuais: string[],
  codigoCriterio: string,
  criteriosCatalogo: Criterio[]
): string[] {
  const alvo = criteriosCatalogo.find((c) => c.codigo === codigoCriterio);
  const jaTem = atuais.includes(codigoCriterio);
  if (jaTem) {
    return atuais.filter((c) => c !== codigoCriterio);
  }
  if (alvo && isCriterioPontualidade(alvo)) {
    const codigosPontualidade = new Set(
      criteriosCatalogo.filter(isCriterioPontualidade).map((c) => c.codigo)
    );
    return [...atuais.filter((c) => !codigosPontualidade.has(c)), codigoCriterio];
  }
  return [...atuais, codigoCriterio];
}

export function isCriterioPontualidade(criterio: Pick<Criterio, 'codigo' | 'grupo' | 'nome'>): boolean {
  const grupo = (criterio.grupo || '').toUpperCase();
  const codigo = (criterio.codigo || '').toUpperCase();
  const nome = (criterio.nome || '').toUpperCase();
  return (
    grupo.includes('PONTUAL') ||
    codigo.includes('PONTUAL') ||
    nome.includes('PONTUAL')
  );
}

/**
 * Calcula dracmas do rascunho para um aluno.
 * Presença (P) rende 1 dracma + soma dos critérios selecionados (sem duplicar se PRESENCA estiver nos critérios).
 */
export function calcularDracmasAlunoRascunho(
  situacao: Situacao | null,
  criteriosCodigos: string[],
  catalogo: Criterio[]
): number {
  if (situacao !== 'P') return 0;
  const mapa = new Map(catalogo.map((c) => [c.codigo, c.dracmas]));
  const temPresencaNosCriterios = criteriosCodigos.some((c) => c.toUpperCase() === 'PRESENCA');
  let total = temPresencaNosCriterios ? 0 : 1;
  for (const cod of criteriosCodigos) {
    total += mapa.get(cod) ?? 0;
  }
  return total;
}

export interface ResumoAulaRascunho {
  p: number;
  f: number;
  fj: number;
  semRegistro: number;
  totalDracmas: number;
}

export function calcularResumoAula(
  itens: Pick<ItemFrequenciaReal, 'situacao' | 'criterios'>[],
  catalogo: Criterio[]
): ResumoAulaRascunho {
  let p = 0;
  let f = 0;
  let fj = 0;
  let semRegistro = 0;
  let totalDracmas = 0;

  for (const item of itens) {
    if (item.situacao === 'P') {
      p += 1;
      totalDracmas += calcularDracmasAlunoRascunho('P', item.criterios, catalogo);
    } else if (item.situacao === 'F') {
      f += 1;
    } else if (item.situacao === 'FJ') {
      fj += 1;
    } else {
      semRegistro += 1;
    }
  }

  return { p, f, fj, semRegistro, totalDracmas };
}

export function formatarNumeroInteiro(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(valor);
}
