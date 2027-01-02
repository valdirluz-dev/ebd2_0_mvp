import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Edit, MessageSquarePlus, Plus, Save, Sliders, Upload } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAtualizarCriterio,
  apiAtualizarMensagemSugestao,
  apiAtualizarParametro,
  apiCriarMensagemSugestao,
  apiCriarMensagensSugestaoLote,
  apiCriarVersiculosLote,
  apiListarCriterios,
  apiListarMensagensSugestao,
  apiListarVersiculos,
  apiObterParametros,
} from '../api/endpoints';
import type {
  CasoMensagemSugestao,
  Criterio,
  GrupoCriterio,
  MensagemSugestao,
  Pagina,
  ParametroSistema,
  SalvarMensagemSugestaoRequest,
  Versiculo,
} from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Select, TextArea, TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { BannerAviso, EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { TabContent, Tabs } from '../components/ui/Tabs';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { ROTULOS_GRUPOS_CRITERIO, rotuloGrupoCriterio } from '../utils/formatters';

const GRUPOS_VALIDOS = new Set<string>([
  'PRESENCA',
  'BIBLIA',
  'PERGUNTAS',
  'INTERACAO',
  'PONTUALIDADE',
  'AULA_MINISTRADA',
  'VISITANTES',
]);

const GRUPOS_OPCOES: { value: GrupoCriterio; label: string }[] = (
  Object.entries(ROTULOS_GRUPOS_CRITERIO) as [GrupoCriterio, string][]
).map(([value, label]) => ({ value, label }));

function obterLimitesParametro(chave: string): { min: number; max?: number } {
  const up = chave.toUpperCase();
  if (up.endsWith('_PCT')) {
    return { min: 0, max: 100 };
  }
  if (/TENTATIV|SESS|VISIT|REJEI|MINUT|BLOQUE/.test(up)) {
    return { min: 1 };
  }
  return { min: 0 };
}

function extrairMensagemErro(err: unknown): string {
  return err instanceof ErroApiException
    ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
    : formatarMensagemErro('ERRO_INTERNO');
}

export function ConfiguracoesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { mostrarToast } = useToast();

  const abaInicial = searchParams.get('aba') || 'criterios';
  const [aba, setAba] = useState(abaInicial);

  const [criterios, setCriterios] = useState<Criterio[]>([]);
  const [parametros, setParametros] = useState<ParametroSistema[]>([]);
  const [mensagensPagina, setMensagensPagina] = useState<Pagina<MensagemSugestao> | null>(null);
  const [versiculos, setVersiculos] = useState<Versiculo[]>([]);

  const [filtroCaso, setFiltroCaso] = useState<string>('');
  const [filtroGrupo, setFiltroGrupo] = useState<string>('');
  const [filtroAtiva, setFiltroAtiva] = useState<string>('');
  const [paginaMsg, setPaginaMsg] = useState(0);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [erroCriterios, setErroCriterios] = useState<string | null>(null);
  const [erroParametros, setErroParametros] = useState<string | null>(null);
  const [erroMensagens, setErroMensagens] = useState<string | null>(null);
  const [erroVersiculos, setErroVersiculos] = useState<string | null>(null);
  const [erroValidacaoCrit, setErroValidacaoCrit] = useState<string | null>(null);
  const [erroValidacaoParam, setErroValidacaoParam] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Modal Mensagem de Sugestão
  const [modalMsg, setModalMsg] = useState(false);
  const [editMsg, setEditMsg] = useState<MensagemSugestao | null>(null);
  const [msgCaso, setMsgCaso] = useState<CasoMensagemSugestao>('ABAIXO_MEDIA');
  const [msgGrupo, setMsgGrupo] = useState<string>('PERGUNTAS');
  const [msgTexto, setMsgTexto] = useState('');
  const [msgAtiva, setMsgAtiva] = useState(true);
  const [erroMsgForm, setErroMsgForm] = useState<string | null>(null);

  // Modal Lote Mensagens
  const [modalLoteMsg, setModalLoteMsg] = useState(false);
  const [loteMsgTexto, setLoteMsgTexto] = useState('');
  const [errosLoteMsg, setErrosLoteMsg] = useState<string[]>([]);

  // Modal Lote Versículos
  const [modalLoteVers, setModalLoteVers] = useState(false);
  const [loteVersTexto, setLoteVersTexto] = useState('');
  const [errosLoteVers, setErrosLoteVers] = useState<string[]>([]);

  const jaCarregouMensagensRef = useRef(false);

  const carregarMensagens = useCallback(async () => {
    setErroMensagens(null);
    try {
      const res = await apiListarMensagensSugestao({
        caso: filtroCaso ? (filtroCaso as CasoMensagemSugestao) : undefined,
        criterioGrupo: filtroGrupo || undefined,
        ativa: filtroAtiva === '' ? undefined : filtroAtiva === 'true',
        page: paginaMsg,
        size: 20,
      });
      setMensagensPagina(res);
    } catch (err) {
      setErroMensagens(extrairMensagemErro(err));
    }
  }, [filtroCaso, filtroGrupo, filtroAtiva, paginaMsg]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    setErroCriterios(null);
    setErroParametros(null);
    setErroMensagens(null);
    setErroVersiculos(null);
    try {
      const [critRes, paramRes, msgRes, versRes] = await Promise.allSettled([
        apiListarCriterios({ incluirInativos: true }),
        apiObterParametros(),
        apiListarMensagensSugestao({ page: 0, size: 20 }),
        apiListarVersiculos(),
      ]);

      if (
        critRes.status === 'rejected' &&
        paramRes.status === 'rejected' &&
        msgRes.status === 'rejected' &&
        versRes.status === 'rejected'
      ) {
        throw critRes.reason;
      }

      if (critRes.status === 'fulfilled') {
        setCriterios(critRes.value);
      } else {
        setErroCriterios(extrairMensagemErro(critRes.reason));
      }

      if (paramRes.status === 'fulfilled') {
        setParametros(Array.isArray(paramRes.value) ? paramRes.value : []);
      } else {
        setErroParametros(extrairMensagemErro(paramRes.reason));
      }

      if (msgRes.status === 'fulfilled') {
        setMensagensPagina(msgRes.value);
      } else {
        setErroMensagens(extrairMensagemErro(msgRes.reason));
      }

      if (versRes.status === 'fulfilled') {
        setVersiculos(versRes.value);
      } else {
        setErroVersiculos(extrairMensagemErro(versRes.reason));
      }
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (!jaCarregouMensagensRef.current) {
      jaCarregouMensagensRef.current = true;
      return;
    }
    void carregarMensagens();
  }, [carregarMensagens]);

  function mudarAba(nova: string) {
    setAba(nova);
    setSearchParams({ aba: nova }, { replace: true });
  }

  async function salvarCriterios(e: React.FormEvent) {
    e.preventDefault();
    setErroValidacaoCrit(null);

    for (const c of criterios) {
      const val = Number(c.dracmas);
      if (!Number.isInteger(val) || val <= 0) {
        setErroValidacaoCrit(
          `O critério "${c.nome}" precisa ter um valor inteiro de dracmas maior que 0.`
        );
        return;
      }
    }

    setSalvando(true);
    try {
      await Promise.all(
        criterios.map((c) =>
          apiAtualizarCriterio(c.id, {
            dracmas: Number(c.dracmas),
            ativo: c.ativo ?? true,
          })
        )
      );
      mostrarToast('Critérios atualizados.', 'sucesso');
      await carregar();
    } catch (err) {
      const msg = extrairMensagemErro(err);
      setErroValidacaoCrit(msg);
      mostrarToast(msg, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function salvarParametros(e: React.FormEvent) {
    e.preventDefault();
    setErroValidacaoParam(null);

    for (const p of parametros) {
      const val = Number(p.valor);
      const limites = obterLimitesParametro(p.chave);
      if (!Number.isInteger(val)) {
        setErroValidacaoParam(
          `O parâmetro "${p.descricao || p.chave}" deve ser um número inteiro.`
        );
        return;
      }
      if (val < limites.min) {
        setErroValidacaoParam(
          `O parâmetro "${p.descricao || p.chave}" deve ser maior ou igual a ${limites.min}.`
        );
        return;
      }
      if (limites.max !== undefined && val > limites.max) {
        setErroValidacaoParam(
          `O parâmetro "${p.descricao || p.chave}" deve estar entre ${limites.min} e ${limites.max}.`
        );
        return;
      }
    }

    setSalvando(true);
    try {
      await Promise.all(parametros.map((p) => apiAtualizarParametro(p.chave, Number(p.valor))));
      mostrarToast('Parâmetros atualizados.', 'sucesso');
      await carregar();
    } catch (err) {
      const msg = extrairMensagemErro(err);
      setErroValidacaoParam(msg);
      mostrarToast(msg, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  function abrirNovaMensagem() {
    setEditMsg(null);
    setMsgCaso('ABAIXO_MEDIA');
    setMsgGrupo('PERGUNTAS');
    setMsgTexto('');
    setMsgAtiva(true);
    setErroMsgForm(null);
    setModalMsg(true);
  }

  function abrirEditarMensagem(m: MensagemSugestao) {
    setEditMsg(m);
    setMsgCaso(m.caso);
    setMsgGrupo(m.criterioGrupo ?? 'PERGUNTAS');
    setMsgTexto(m.texto);
    setMsgAtiva(Boolean(m.ativa));
    setErroMsgForm(null);
    setModalMsg(true);
  }

  async function salvarMensagem(e: React.FormEvent) {
    e.preventDefault();
    setErroMsgForm(null);
    const textoLimpo = msgTexto.trim();
    if (!textoLimpo) {
      setErroMsgForm('Informe o texto da mensagem.');
      return;
    }
    if (textoLimpo.length > 300) {
      setErroMsgForm('O texto da mensagem deve ter no máximo 300 caracteres.');
      return;
    }
    if (msgCaso === 'ABAIXO_MEDIA' && !GRUPOS_VALIDOS.has(msgGrupo)) {
      setErroMsgForm('Selecione um grupo de critério válido.');
      return;
    }

    setSalvando(true);
    try {
      const payload: SalvarMensagemSugestaoRequest = {
        caso: msgCaso,
        criterioGrupo: msgCaso === 'ABAIXO_MEDIA' ? msgGrupo : null,
        texto: textoLimpo,
        ativa: Boolean(msgAtiva),
      };
      if (editMsg) {
        await apiAtualizarMensagemSugestao(editMsg.id, payload);
      } else {
        await apiCriarMensagemSugestao(payload);
      }
      mostrarToast('Mensagem de sugestão salva.', 'sucesso');
      setModalMsg(false);
      await carregarMensagens();
    } catch (err) {
      setErroMsgForm(extrairMensagemErro(err));
    } finally {
      setSalvando(false);
    }
  }

  async function importarLoteMensagens(e: React.FormEvent) {
    e.preventDefault();
    setErrosLoteMsg([]);
    const linhas = loteMsgTexto.split('\n');
    const erros: string[] = [];
    const parsed: SalvarMensagemSugestaoRequest[] = [];

    linhas.forEach((raw, idx) => {
      const linha = raw.trim();
      if (!linha) return;
      const partes = linha.split('|').map((p) => p.trim());
      if (partes.length < 3) {
        erros.push(
          `Linha ${idx + 1}: use "ABAIXO_MEDIA ou ACIMA_MEDIA | GRUPO_OU_VAZIO | Texto".`
        );
        return;
      }
      const [casoRaw, grupoRaw, ...resto] = partes;
      const casoUp = casoRaw.toUpperCase();
      const grupoUp = grupoRaw.toUpperCase();
      const texto = resto.join(' | ').trim();
      if (casoUp !== 'ABAIXO_MEDIA' && casoUp !== 'ACIMA_MEDIA') {
        erros.push(`Linha ${idx + 1}: caso "${casoRaw}" deve ser ABAIXO_MEDIA ou ACIMA_MEDIA.`);
        return;
      }
      if (casoUp === 'ABAIXO_MEDIA') {
        if (!grupoUp || !GRUPOS_VALIDOS.has(grupoUp)) {
          erros.push(
            `Linha ${idx + 1}: grupo "${grupoRaw}" inválido. Use PRESENCA, BIBLIA, PERGUNTAS, INTERACAO, PONTUALIDADE, AULA_MINISTRADA ou VISITANTES.`
          );
          return;
        }
      }
      if (!texto) {
        erros.push(`Linha ${idx + 1}: informe o texto da mensagem.`);
        return;
      }
      if (texto.length > 300) {
        erros.push(`Linha ${idx + 1}: o texto deve ter no máximo 300 caracteres.`);
        return;
      }
      parsed.push({
        caso: casoUp as CasoMensagemSugestao,
        criterioGrupo: casoUp === 'ACIMA_MEDIA' ? null : grupoUp,
        texto,
        ativa: true,
      });
    });

    if (erros.length > 0) {
      setErrosLoteMsg(erros);
      return;
    }
    if (parsed.length === 0) {
      setErrosLoteMsg(['Informe pelo menos uma mensagem válida.']);
      return;
    }

    setSalvando(true);
    try {
      const res = await apiCriarMensagensSugestaoLote(parsed);
      const qtd = res?.inseridas ?? parsed.length;
      mostrarToast(`${qtd} mensagem(ns) importada(s).`, 'sucesso');
      setModalLoteMsg(false);
      setLoteMsgTexto('');
      await carregarMensagens();
    } catch (err) {
      if (err instanceof ErroApiException) {
        const listaErros = err.erros?.length
          ? err.erros.map((er) => `${er.campo}: ${er.mensagem}`)
          : [formatarMensagemErro(err.codigo, err.detalhes, err.message)];
        setErrosLoteMsg(listaErros);
      } else {
        setErrosLoteMsg([formatarMensagemErro('ERRO_INTERNO')]);
      }
    } finally {
      setSalvando(false);
    }
  }

  async function importarLoteVersiculos(e: React.FormEvent) {
    e.preventDefault();
    setErrosLoteVers([]);
    const linhas = loteVersTexto.split('\n');
    const erros: string[] = [];
    const parsed: { referencia: string; texto: string }[] = [];

    linhas.forEach((raw, idx) => {
      const linha = raw.trim();
      if (!linha) return;
      const sep = linha.indexOf('|');
      if (sep <= 0) {
        erros.push(`Linha ${idx + 1}: use o formato "Referência | Texto".`);
        return;
      }
      const referencia = linha.slice(0, sep).trim();
      const texto = linha.slice(sep + 1).trim();
      if (!referencia || !texto) {
        erros.push(`Linha ${idx + 1}: referência e texto são obrigatórios.`);
        return;
      }
      parsed.push({ referencia, texto });
    });

    if (erros.length > 0) {
      setErrosLoteVers(erros);
      return;
    }
    if (parsed.length === 0) {
      setErrosLoteVers(['Informe pelo menos um versículo.']);
      return;
    }

    setSalvando(true);
    try {
      const res = await apiCriarVersiculosLote(parsed);
      const qtd = res?.criados ?? res?.inseridos ?? parsed.length;
      mostrarToast(`${qtd} versículo(s) cadastrado(s).`, 'sucesso');
      setModalLoteVers(false);
      setLoteVersTexto('');
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        const listaErros = err.erros?.length
          ? err.erros.map((er) => `${er.campo}: ${er.mensagem}`)
          : [formatarMensagemErro(err.codigo, err.detalhes, err.message)];
        setErrosLoteVers(listaErros);
      } else {
        setErrosLoteVers([formatarMensagemErro('ERRO_INTERNO')]);
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Configurações"
        subtitulo="Valores dos critérios, parâmetros gerais, mensagens de sugestão e versículos"
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : (
        <Tabs
          value={aba}
          onValueChange={mudarAba}
          tabs={[
            { value: 'criterios', label: 'Critérios' },
            { value: 'parametros', label: 'Parâmetros' },
            { value: 'sugestoes', label: 'Mensagens de sugestão' },
            { value: 'versiculos', label: 'Versículos' },
          ]}
        >
          {/* Aba Critérios */}
          <TabContent value="criterios" className="mt-4">
            {erroCriterios ? (
              <ErrorState mensagem={erroCriterios} aoTentarNovamente={carregar} />
            ) : criterios.length === 0 ? (
              <EmptyState
                icone={Sliders}
                titulo="Nenhum critério retornado"
                descricao="Não foi possível listar critérios configuráveis no momento."
              />
            ) : (
              <form
                onSubmit={salvarCriterios}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4 shadow-[var(--shadow-sm)]"
              >
                {erroValidacaoCrit && <BannerAviso tipo="erro" titulo={erroValidacaoCrit} />}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {criterios.map((c, idx) => (
                    <div
                      key={c.id || c.codigo}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-[var(--color-text)]">{c.nome}</p>
                            <StatusBadge status={(c.ativo ?? true) ? 'ATIVO' : 'INATIVO'} compacto />
                          </div>
                          <p className="text-xs text-[var(--color-text-muted)]">
                            {rotuloGrupoCriterio(c.grupo)} · {c.codigo}
                          </p>
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)] cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={c.ativo ?? true}
                            onChange={(e) => {
                              const ativoVal = e.target.checked;
                              setCriterios((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, ativo: ativoVal } : item
                                )
                              );
                            }}
                            className="w-4 h-4"
                          />
                          Ativo
                        </label>
                      </div>
                      <TextField
                        label="Dracmas"
                        type="number"
                        min={1}
                        step={1}
                        required
                        value={String(c.dracmas)}
                        hint="Número inteiro maior que 0."
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCriterios((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, dracmas: v } : item))
                          );
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" loading={salvando}>
                    <Save className="w-4 h-4" />
                    Salvar critérios
                  </Button>
                </div>
              </form>
            )}
          </TabContent>

          {/* Aba Parâmetros */}
          <TabContent value="parametros" className="mt-4">
            {erroParametros ? (
              <ErrorState mensagem={erroParametros} aoTentarNovamente={carregar} />
            ) : parametros.length === 0 ? (
              <EmptyState
                icone={Sliders}
                titulo="Nenhum parâmetro configurado"
                descricao="Não há parâmetros editáveis retornados pelo servidor."
              />
            ) : (
              <form
                onSubmit={salvarParametros}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-4 max-w-2xl shadow-[var(--shadow-sm)]"
              >
                {erroValidacaoParam && <BannerAviso tipo="erro" titulo={erroValidacaoParam} />}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {parametros.map((p, idx) => {
                    const limites = obterLimitesParametro(p.chave);
                    const faixa =
                      limites.max !== undefined
                        ? `Inteiro de ${limites.min} a ${limites.max}`
                        : `Inteiro >= ${limites.min}`;
                    return (
                      <TextField
                        key={p.chave}
                        label={p.descricao || p.chave}
                        type="number"
                        min={limites.min}
                        max={limites.max}
                        step={1}
                        required
                        value={String(p.valor)}
                        hint={`${p.chave} · ${faixa}`}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setParametros((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, valor: val } : item))
                          );
                        }}
                      />
                    );
                  })}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" loading={salvando}>
                    <Save className="w-4 h-4" />
                    Salvar parâmetros
                  </Button>
                </div>
              </form>
            )}
          </TabContent>

          {/* Aba Mensagens de sugestão */}
          <TabContent value="sugestoes" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 min-w-[240px]">
                <Select
                  label="Filtrar caso"
                  value={filtroCaso}
                  onChange={(e) => {
                    setFiltroCaso(e.target.value);
                    setPaginaMsg(0);
                  }}
                  options={[
                    { value: '', label: 'Todos os casos' },
                    { value: 'ABAIXO_MEDIA', label: 'Abaixo da média' },
                    { value: 'ACIMA_MEDIA', label: 'Acima da média' },
                  ]}
                />
                <Select
                  label="Filtrar grupo"
                  value={filtroGrupo}
                  onChange={(e) => {
                    setFiltroGrupo(e.target.value);
                    setPaginaMsg(0);
                  }}
                  options={[{ value: '', label: 'Todos os grupos' }, ...GRUPOS_OPCOES]}
                />
                <Select
                  label="Filtrar status"
                  value={filtroAtiva}
                  onChange={(e) => {
                    setFiltroAtiva(e.target.value);
                    setPaginaMsg(0);
                  }}
                  options={[
                    { value: '', label: 'Todas' },
                    { value: 'true', label: 'Ativas' },
                    { value: 'false', label: 'Inativas' },
                  ]}
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setErrosLoteMsg([]);
                    setModalLoteMsg(true);
                  }}
                >
                  <Upload className="w-4 h-4" />
                  Importar em lote
                </Button>
                <Button onClick={abrirNovaMensagem}>
                  <Plus className="w-4 h-4" />
                  Nova mensagem
                </Button>
              </div>
            </div>

            {erroMensagens ? (
              <ErrorState mensagem={erroMensagens} aoTentarNovamente={carregarMensagens} />
            ) : !mensagensPagina || mensagensPagina.content.length === 0 ? (
              <EmptyState
                icone={MessageSquarePlus}
                titulo="Nenhuma mensagem de sugestão encontrada"
                descricao="Cadastre mensagens exibidas no painel de Desempenho dos alunos."
              />
            ) : (
              <div className="space-y-3">
                {mensagensPagina.content.map((m) => (
                  <article
                    key={m.id}
                    className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[var(--color-primary)]">
                          {m.caso === 'ACIMA_MEDIA' ? 'Acima da média' : 'Abaixo da média'}
                        </span>
                        {m.criterioGrupo && (
                          <span className="text-xs text-[var(--color-text-muted)]">
                            · {rotuloGrupoCriterio(m.criterioGrupo)}
                          </span>
                        )}
                        <StatusBadge status={m.ativa ? 'ATIVO' : 'INATIVO'} />
                      </div>
                      <p className="text-sm text-[var(--color-text)]">{m.texto}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => abrirEditarMensagem(m)}>
                      <Edit className="w-3.5 h-3.5" />
                      Editar
                    </Button>
                  </article>
                ))}

                {mensagensPagina.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={paginaMsg === 0}
                      onClick={() => setPaginaMsg((p) => Math.max(0, p - 1))}
                    >
                      Anterior
                    </Button>
                    <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      Página {mensagensPagina.page + 1} de {mensagensPagina.totalPages}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={Boolean(mensagensPagina.last)}
                      onClick={() => setPaginaMsg((p) => p + 1)}
                    >
                      Próxima
                    </Button>
                  </div>
                )}
              </div>
            )}
          </TabContent>

          {/* Aba Versículos */}
          <TabContent value="versiculos" className="mt-4 space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setErrosLoteVers([]);
                  setModalLoteVers(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Adicionar em lote
              </Button>
            </div>

            {erroVersiculos ? (
              <ErrorState mensagem={erroVersiculos} aoTentarNovamente={carregar} />
            ) : versiculos.length === 0 ? (
              <EmptyState
                icone={BookOpen}
                titulo="Nenhum versículo cadastrado"
                descricao="Cadastre versículos em lote para os cartões de aniversário da turma."
              />
            ) : (
              <div className="space-y-3">
                {versiculos.map((v) => (
                  <article
                    key={v.id}
                    className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  >
                    <h3 className="text-sm font-bold text-[var(--color-primary)]">
                      {v.referencia}
                    </h3>
                    <p className="text-sm text-[var(--color-text)] mt-1">{v.texto}</p>
                  </article>
                ))}
              </div>
            )}
          </TabContent>
        </Tabs>
      )}

      {/* Modal Criar/Editar Mensagem de Sugestão */}
      <Dialog
        open={modalMsg}
        onOpenChange={(o) => !salvando && setModalMsg(o)}
        title={editMsg ? 'Editar mensagem de sugestão' : 'Nova mensagem de sugestão'}
      >
        <form onSubmit={salvarMensagem} className="flex flex-col gap-4">
          {erroMsgForm && <BannerAviso tipo="erro" titulo={erroMsgForm} />}

          <Select
            label="Caso"
            value={msgCaso}
            onChange={(e) => setMsgCaso(e.target.value as CasoMensagemSugestao)}
            options={[
              { value: 'ABAIXO_MEDIA', label: 'Abaixo da média (requer grupo de critério)' },
              { value: 'ACIMA_MEDIA', label: 'Acima da média em todos' },
            ]}
          />
          {msgCaso === 'ABAIXO_MEDIA' && (
            <Select
              label="Grupo de critério"
              value={msgGrupo}
              onChange={(e) => setMsgGrupo(e.target.value)}
              options={GRUPOS_OPCOES}
            />
          )}
          <TextArea
            label="Texto da mensagem"
            rows={4}
            maxLength={300}
            value={msgTexto}
            onChange={(e) => setMsgTexto(e.target.value)}
            hint={`${msgTexto.length} / 300 caracteres`}
            required
          />
          <label className="flex items-center gap-2 min-h-[44px] text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={msgAtiva}
              onChange={(e) => setMsgAtiva(e.target.checked)}
              className="w-5 h-5"
            />
            <span>Mensagem ativa</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalMsg(false)} disabled={salvando}>
              Cancelar
            </Button>
            <Button type="submit" loading={salvando}>
              Salvar
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Importar Lote Mensagens */}
      <Dialog
        open={modalLoteMsg}
        onOpenChange={(o) => !salvando && setModalLoteMsg(o)}
        title="Importar mensagens em lote"
        description='Uma mensagem por linha (até 300 caracteres): "ABAIXO_MEDIA | GRUPO | Texto" ou "ACIMA_MEDIA | | Texto". Todas entram como ativas.'
      >
        <form onSubmit={importarLoteMensagens} className="flex flex-col gap-4">
          <TextArea
            label="Mensagens"
            rows={6}
            value={loteMsgTexto}
            onChange={(e) => setLoteMsgTexto(e.target.value)}
            placeholder="ABAIXO_MEDIA | INTERACAO | Participe mais das discussões em sala!"
            required
          />
          {errosLoteMsg.length > 0 && (
            <div
              role="alert"
              className="rounded-[var(--radius-sm)] border border-[var(--color-error)] bg-[var(--badge-error-bg)] text-[var(--badge-error-text)] p-3 text-xs space-y-1"
            >
              <p className="font-bold">Nada foi salvo. Corrija as linhas indicadas e envie de novo:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {errosLoteMsg.map((er, i) => (
                  <li key={i}>{er}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalLoteMsg(false)} disabled={salvando}>
              Cancelar
            </Button>
            <Button type="submit" loading={salvando}>
              Importar lote
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Importar Lote Versículos */}
      <Dialog
        open={modalLoteVers}
        onOpenChange={(o) => !salvando && setModalLoteVers(o)}
        title="Adicionar versículos em lote"
        description='Um versículo por linha, separando referência e texto com "|".'
      >
        <form onSubmit={importarLoteVersiculos} className="flex flex-col gap-4">
          <TextArea
            label="Versículos"
            rows={6}
            value={loteVersTexto}
            onChange={(e) => setLoteVersTexto(e.target.value)}
            placeholder="Salmos 119:105 | Lâmpada para os meus pés é tua palavra..."
            required
          />
          {errosLoteVers.length > 0 && (
            <div
              role="alert"
              className="rounded-[var(--radius-sm)] border border-[var(--color-error)] bg-[var(--badge-error-bg)] text-[var(--badge-error-text)] p-3 text-xs space-y-1"
            >
              <p className="font-bold">Nada foi salvo. Corrija as linhas indicadas e envie de novo:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {errosLoteVers.map((er, i) => (
                  <li key={i}>{er}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalLoteVers(false)} disabled={salvando}>
              Cancelar
            </Button>
            <Button type="submit" loading={salvando}>
              Salvar lote
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
