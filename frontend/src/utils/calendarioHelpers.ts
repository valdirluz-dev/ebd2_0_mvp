import type { Aula, Evento, TipoAula } from '../api/tipos';

export type FiltroTipoCalendario = 'TODOS' | 'EBD' | 'DOUTRINA' | 'EVENTO' | 'CANCELADA';

export const NOME_TIPO_ATIVIDADE: Record<TipoAula, string> = {
  EBD: 'EBD',
  DOUTRINA: 'Culto de Doutrina',
};

/**
 * Traduz o identificador interno da API (EBD | DOUTRINA) para o nome institucional exibido na interface.
 */
export function formatarNomeAtividade(tipo: TipoAula): string {
  return NOME_TIPO_ATIVIDADE[tipo];
}

export interface CelulaDiaCalendario {
  dataIso: string;
  dia: number;
  mesIso: string;
  foraDoMes: boolean;
  ehHoje: boolean;
}

const MESES_NOMES = [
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

const DIAS_SEMANA_EXTENSO = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export function formatarMesPartes(mesIso: string): { mesNome: string; ano: string } {
  const match = /^(\d{4})-(\d{2})$/.exec(mesIso);
  if (!match) return { mesNome: mesIso, ano: '' };
  const idx = Number(match[2]) - 1;
  return {
    mesNome: MESES_NOMES[idx] ?? match[2],
    ano: match[1],
  };
}

export function formatarDataCabecalhoDia(dataIso: string): {
  dia: string;
  mesNome: string;
  ano: string;
  diaSemana: string;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dataIso);
  if (!match) {
    return { dia: dataIso, mesNome: '', ano: '', diaSemana: '' };
  }
  const anoNum = Number(match[1]);
  const mesNum = Number(match[2]);
  const diaNum = Number(match[3]);
  const dt = new Date(anoNum, mesNum - 1, diaNum);
  return {
    dia: String(diaNum).padStart(2, '0'),
    mesNome: (MESES_NOMES[mesNum - 1] ?? match[2]).toLowerCase(),
    ano: match[1],
    diaSemana: DIAS_SEMANA_EXTENSO[dt.getDay()] ?? '',
  };
}

function formatarIsoLocal(ano: number, mesIdx: number, dia: number): {
  dataIso: string;
  mesIso: string;
} {
  const dt = new Date(ano, mesIdx, dia);
  const a = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return {
    dataIso: `${a}-${m}-${d}`,
    mesIso: `${a}-${m}`,
  };
}

/**
 * Gera a grade mensal completa (sempre múltiplos de 7), incluindo dias discretos dos meses adjacentes.
 */
export function gerarGradeMensal(mesIso: string, hojeIso: string): CelulaDiaCalendario[] {
  const match = /^(\d{4})-(\d{2})$/.exec(mesIso);
  if (!match) return [];

  const ano = Number(match[1]);
  const mesIdx = Number(match[2]) - 1;
  const primeiroDiaSemana = new Date(ano, mesIdx, 1).getDay();
  const totalDiasMes = new Date(ano, mesIdx + 1, 0).getDate();
  const totalCelulas = Math.ceil((primeiroDiaSemana + totalDiasMes) / 7) * 7;

  const celulas: CelulaDiaCalendario[] = [];
  for (let i = 0; i < totalCelulas; i++) {
    const offsetDia = i - primeiroDiaSemana + 1;
    const { dataIso, mesIso: celulaMesIso } = formatarIsoLocal(ano, mesIdx, offsetDia);
    const dt = new Date(ano, mesIdx, offsetDia);
    celulas.push({
      dataIso,
      dia: dt.getDate(),
      mesIso: celulaMesIso,
      foraDoMes: celulaMesIso !== mesIso,
      ehHoje: dataIso === hojeIso,
    });
  }

  return celulas;
}

export function obterCategoriasEventos(eventos: Evento[]): string[] {
  const unicas = new Set<string>();
  for (const ev of eventos) {
    const cat = ev.categoria?.trim();
    if (cat) unicas.add(cat);
  }
  return Array.from(unicas).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function normalizarTextoBusca(texto?: string | null): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filtrarItensCalendario(
  aulas: Aula[],
  eventos: Evento[],
  filtroTipo: FiltroTipoCalendario,
  busca: string,
  categoriaEvento: string
): { aulas: Aula[]; eventos: Evento[] } {
  const termo = normalizarTextoBusca(busca);
  const categoriaNormalizada = normalizarTextoBusca(categoriaEvento);

  const aulasFiltradas = aulas.filter((aula) => {
    if (categoriaNormalizada) return false;

    if (filtroTipo === 'EVENTO') return false;
    if (filtroTipo === 'CANCELADA' && aula.status !== 'CANCELADA') return false;
    if (filtroTipo === 'EBD' && (aula.tipo !== 'EBD' || aula.status === 'CANCELADA')) return false;
    if (filtroTipo === 'DOUTRINA' && (aula.tipo !== 'DOUTRINA' || aula.status === 'CANCELADA')) {
      return false;
    }

    if (!termo) return true;
    const textoAula = normalizarTextoBusca(
      [
        formatarNomeAtividade(aula.tipo),
        aula.tipo === 'EBD' ? 'escola biblica dominical' : 'culto de doutrina',
        aula.status === 'CANCELADA' ? 'cancelada cancelado' : 'ativa ativo',
        aula.ultimaDoTrimestre ? 'ultima do trimestre' : '',
        aula.data,
      ].join(' ')
    );
    return textoAula.includes(termo);
  });

  const eventosFiltrados = eventos.filter((ev) => {
    if (filtroTipo === 'EBD' || filtroTipo === 'DOUTRINA' || filtroTipo === 'CANCELADA') {
      return false;
    }

    if (categoriaNormalizada) {
      if (normalizarTextoBusca(ev.categoria) !== categoriaNormalizada) return false;
    }

    if (!termo) return true;
    const textoEvento = normalizarTextoBusca(
      [ev.titulo, ev.descricao, ev.categoria, 'evento', ev.data].join(' ')
    );
    return textoEvento.includes(termo);
  });

  return { aulas: aulasFiltradas, eventos: eventosFiltrados };
}

export function rotuloContagemMes(qtdAulas: number, qtdEventos: number): string {
  const partes: string[] = [];
  if (qtdAulas > 0) partes.push(`${qtdAulas} ${qtdAulas === 1 ? 'aula' : 'aulas'}`);
  if (qtdEventos > 0) partes.push(`${qtdEventos} ${qtdEventos === 1 ? 'evento' : 'eventos'}`);
  return partes.length > 0 ? partes.join(' · ') : 'Sem registros';
}

export function normalizarCorEvento(cor?: string | null): string | undefined {
  const limpa = cor?.trim();
  if (!limpa) return undefined;
  const lower = limpa.toLowerCase();
  if (lower === '#003366') return undefined;
  if (lower === '#006633') return undefined;
  if (/^#[0-9a-fA-F]{6}$/.test(limpa)) return limpa;
  if (/^#[0-9a-fA-F]{3}$/.test(limpa)) {
    const [, r, g, b] = limpa.split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return undefined;
}

/**
 * Converte cor hex personalizada do evento em estilo translúcido harmonizado com o tema.
 */
export function gerarEstiloChipEvento(
  corHex: string | undefined,
  ehDark: boolean
): { backgroundColor: string; color: string; dotColor: string } | undefined {
  if (!corHex || !/^#[0-9a-fA-F]{6}$/.test(corHex)) return undefined;
  const r = parseInt(corHex.slice(1, 3), 16);
  const g = parseInt(corHex.slice(3, 5), 16);
  const b = parseInt(corHex.slice(5, 7), 16);

  if (ehDark) {
    // Clareia o texto para manter alto contraste AA sobre fundo escuro translúcido
    const lr = Math.round(r + (255 - r) * 0.58);
    const lg = Math.round(g + (255 - g) * 0.58);
    const lb = Math.round(b + (255 - b) * 0.58);
    return {
      backgroundColor: `rgba(${r}, ${g}, ${b}, 0.2)`,
      color: `rgb(${lr}, ${lg}, ${lb})`,
      dotColor: corHex,
    };
  }

  // Escurece o texto no tema claro para preservar legibilidade AA
  const dr = Math.round(r * 0.58);
  const dg = Math.round(g * 0.58);
  const db = Math.round(b * 0.58);
  return {
    backgroundColor: `rgba(${r}, ${g}, ${b}, 0.13)`,
    color: `rgb(${dr}, ${dg}, ${db})`,
    dotColor: corHex,
  };
}

export type ItemCronologicoCalendario =
  | {
      chave: string;
      tipoItem: 'AULA';
      data: string;
      aula: Aula;
    }
  | {
      chave: string;
      tipoItem: 'EVENTO';
      data: string;
      evento: Evento;
    };

export interface GrupoDiaCalendario {
  dataIso: string;
  aulas: Aula[];
  eventos: Evento[];
}

export function agruparItensPorDia(
  aulas: Aula[],
  eventos: Evento[],
  mesIso?: string
): GrupoDiaCalendario[] {
  const mapa = new Map<string, GrupoDiaCalendario>();

  for (const aula of aulas) {
    if (mesIso && !aula.data.startsWith(mesIso)) continue;
    const grupo = mapa.get(aula.data) ?? { dataIso: aula.data, aulas: [], eventos: [] };
    grupo.aulas.push(aula);
    mapa.set(aula.data, grupo);
  }

  for (const evento of eventos) {
    if (mesIso && !evento.data.startsWith(mesIso)) continue;
    const grupo = mapa.get(evento.data) ?? { dataIso: evento.data, aulas: [], eventos: [] };
    grupo.eventos.push(evento);
    mapa.set(evento.data, grupo);
  }

  return Array.from(mapa.values()).sort((a, b) => a.dataIso.localeCompare(b.dataIso));
}

export function obterProximosItens(
  aulas: Aula[],
  eventos: Evento[],
  referenciaIso: string,
  limite = 6
): ItemCronologicoCalendario[] {
  const todos: ItemCronologicoCalendario[] = [];

  for (const aula of aulas) {
    if (aula.status === 'CANCELADA') continue;
    todos.push({ chave: `aula-${aula.id}`, tipoItem: 'AULA', data: aula.data, aula });
  }
  for (const evento of eventos) {
    todos.push({ chave: `ev-${evento.id}`, tipoItem: 'EVENTO', data: evento.data, evento });
  }

  todos.sort((a, b) => {
    const cmpData = a.data.localeCompare(b.data);
    if (cmpData !== 0) return cmpData;
    // Eventos em destaque ou aulas ordenados de forma estável
    if (a.tipoItem !== b.tipoItem) return a.tipoItem === 'EVENTO' ? -1 : 1;
    return a.chave.localeCompare(b.chave);
  });

  const futuros = todos.filter((item) => item.data >= referenciaIso);
  return futuros.slice(0, limite);
}
