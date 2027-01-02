import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Book,
  BookOpen,
  Edit,
  ExternalLink,
  FileCode2,
  FileText,
  HardDrive,
  Link2,
  Play,
  Plus,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import {
  apiAtualizarMaterial,
  apiListarMateriais,
  apiRemoverMaterial,
} from '../api/endpoints';
import type {
  CategoriaMaterial,
  MaterialResponse,
  TipoConteudoMaterial,
} from '../api/tipos';
import { MaterialFormDialog } from '../components/materiais/MaterialFormDialog';
import { ReconciliarDialog } from '../components/materiais/ReconciliarDialog';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { Dialog } from '../components/ui/Dialog';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro } from '../mensagens';
import {
  formatarTamanhoBytes,
  materialParaDadosRequest,
  montarFormDataMaterial,
  ordenarMateriaisPorOrdemETitulo,
  rotuloCategoriaMaterial,
  rotuloTipoConteudoMaterial,
  validarUrlHttpEstrita,
} from '../utils/materiaisHelpers';

type FiltroCategoria = 'TODAS' | CategoriaMaterial;

function iconeCategoria(categoria: CategoriaMaterial) {
  switch (categoria) {
    case 'REVISTA':
      return ScrollText;
    case 'VIDEO':
      return Play;
    case 'EBOOK':
      return Book;
    default:
      return BookOpen;
  }
}

function iconeTipoConteudo(tipo: TipoConteudoMaterial) {
  switch (tipo) {
    case 'LINK':
      return Link2;
    case 'PDF':
      return FileText;
    case 'PAGINA':
      return FileCode2;
    default:
      return FileText;
  }
}

function MaterialPreview({ material }: { material: MaterialResponse }) {
  const [falhou, setFalhou] = useState(false);
  const urlPreview = material.previewUrl?.trim() ?? '';
  const previewValida = Boolean(urlPreview) && validarUrlHttpEstrita(urlPreview) && !falhou;
  const IconeCat = iconeCategoria(material.categoria);

  if (previewValida) {
    return (
      <img
        src={urlPreview}
        alt={`Capa de ${material.titulo}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFalhou(true)}
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[var(--color-primary)] bg-[var(--badge-primary-bg)]/45 px-4 text-center">
      <IconeCat className="w-9 h-9" aria-hidden="true" />
      <span className="text-xs font-semibold text-[var(--color-text-muted)]">
        {rotuloCategoriaMaterial(material.categoria)} · {rotuloTipoConteudoMaterial(material.tipoConteudo)}
      </span>
    </div>
  );
}

export function MateriaisPage() {
  const { usuario } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();

  const ehProfessor = usuario?.perfil === 'PROFESSOR';

  const [materiais, setMateriais] = useState<MaterialResponse[]>([]);
  const [filtroCat, setFiltroCat] = useState<FiltroCategoria>('TODAS');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<{ mensagem: string; requestId?: string | null } | null>(null);

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [editando, setEditando] = useState<MaterialResponse | null>(null);
  const [removerAlvo, setRemoverAlvo] = useState<MaterialResponse | null>(null);
  const [modalReconciliarAberto, setModalReconciliarAberto] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [reordenandoId, setReordenandoId] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await apiListarMateriais(Boolean(usuario));
      setMateriais(ordenarMateriaisPorOrdemETitulo(Array.isArray(lista) ? lista : []));
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro({
          mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
          requestId: err.requestId,
        });
      } else {
        setErro({ mensagem: formatarMensagemErro('ERRO_INTERNO') });
      }
    } finally {
      setCarregando(false);
    }
  }, [usuario]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const materiaisFiltrados = useMemo(() => {
    if (filtroCat === 'TODAS') return materiais;
    return materiais.filter((m) => m.categoria === filtroCat);
  }, [materiais, filtroCat]);

  const proximaOrdem = useMemo(() => {
    if (materiais.length === 0) return 1;
    const maior = Math.max(...materiais.map((m) => m.ordem ?? 0));
    return maior + 1;
  }, [materiais]);

  function abrirNovo() {
    setEditando(null);
    setModalFormAberto(true);
  }

  function abrirEditar(material: MaterialResponse) {
    setEditando(material);
    setModalFormAberto(true);
  }

  function abrirMaterial(material: MaterialResponse) {
    if (material.tipoConteudo === 'LINK') {
      const url = material.url?.trim() ?? '';
      if (!validarUrlHttpEstrita(url)) {
        mostrarToast('Link de material inválido. Avise o professor.', 'erro');
        return;
      }
      const novaAba = window.open(url, '_blank', 'noopener,noreferrer');
      if (!novaAba) {
        mostrarToast('Não foi possível abrir o link em nova aba. Verifique o bloqueador de pop-ups.', 'aviso');
      }
      return;
    }

    // PDF e PAGINA abrem no visualizador interno autenticado (/materiais/:id)
    navigate(`/materiais/${encodeURIComponent(material.id)}`);
  }

  async function confirmarRemover() {
    if (!removerAlvo || removendo) return;
    setRemovendo(true);
    try {
      await apiRemoverMaterial(removerAlvo.id);
      mostrarToast('Material removido com sucesso.', 'sucesso');
      setRemoverAlvo(null);
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      } else {
        mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
      }
    } finally {
      setRemovendo(false);
    }
  }

  async function moverMaterial(material: MaterialResponse, direcao: -1 | 1) {
    if (!ehProfessor || reordenandoId) return;

    const listaVisivel = materiaisFiltrados;
    const idxVisivel = listaVisivel.findIndex((m) => m.id === material.id);
    const idxAlvoVisivel = idxVisivel + direcao;
    if (idxVisivel < 0 || idxAlvoVisivel < 0 || idxAlvoVisivel >= listaVisivel.length) {
      return;
    }

    const outro = listaVisivel[idxAlvoVisivel];
    const ordemAtual = material.ordem ?? 0;
    const ordemOutro = outro.ordem ?? 0;

    // Montar pares de atualização garantindo valores distintos caso ambos tenham a mesma ordem
    let atualizacoes: { item: MaterialResponse; novaOrdem: number }[];
    if (ordemAtual !== ordemOutro) {
      atualizacoes = [
        { item: material, novaOrdem: ordemOutro },
        { item: outro, novaOrdem: ordemAtual },
      ];
    } else {
      const novaLista = [...materiais];
      const idxA = novaLista.findIndex((m) => m.id === material.id);
      const idxB = novaLista.findIndex((m) => m.id === outro.id);
      if (idxA < 0 || idxB < 0) return;
      [novaLista[idxA], novaLista[idxB]] = [novaLista[idxB], novaLista[idxA]];
      atualizacoes = novaLista
        .map((item, idx) => ({ item, novaOrdem: idx + 1 }))
        .filter(({ item, novaOrdem }) => item.ordem !== novaOrdem);
    }

    if (atualizacoes.length === 0) return;

    setReordenandoId(material.id);
    try {
      for (const { item, novaOrdem } of atualizacoes) {
        const dados = materialParaDadosRequest(item, novaOrdem);
        const fd = montarFormDataMaterial(dados);
        await apiAtualizarMaterial(item.id, fd);
      }
      mostrarToast('Ordem dos materiais atualizada.', 'sucesso');
      await carregar();
    } catch (err) {
      const mensagem =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      mostrarToast(`Não foi possível salvar a nova ordem: ${mensagem}`, 'erro');
      // Recarrega do servidor para garantir que a UI nunca mostre uma ordem não persistida
      await carregar();
    } finally {
      setReordenandoId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Materiais"
        subtitulo="Revistas, vídeos e e-books para acompanhar os estudos da EBD."
        acoes={
          ehProfessor ? (
            <>
              <Button variant="outline" onClick={() => setModalReconciliarAberto(true)}>
                <HardDrive className="w-4 h-4" aria-hidden="true" />
                <span>Arquivos órfãos</span>
              </Button>
              <Button onClick={abrirNovo}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Novo material</span>
              </Button>
            </>
          ) : undefined
        }
      />

      <Chips<FiltroCategoria>
        ariaLabel="Filtrar materiais por categoria"
        value={filtroCat}
        onChange={setFiltroCat}
        options={[
          { value: 'TODAS', label: 'Todos' },
          { value: 'REVISTA', label: 'Revistas' },
          { value: 'VIDEO', label: 'Vídeos' },
          { value: 'EBOOK', label: 'E-books' },
        ]}
      />

      {carregando ? (
        <SkeletonLista quantidade={3} />
      ) : erro ? (
        <ErrorState
          mensagem={erro.mensagem}
          requestId={erro.requestId}
          aoTentarNovamente={() => void carregar()}
        />
      ) : materiaisFiltrados.length === 0 ? (
        <EmptyState
          icone={BookOpen}
          titulo={
            filtroCat === 'TODAS'
              ? 'Nenhum material disponível'
              : `Nenhum item em ${rotuloCategoriaMaterial(filtroCat)}`
          }
          descricao={
            ehProfessor
              ? 'Cadastre um link externo, arquivo PDF ou página HTML para disponibilizar aos alunos.'
              : 'Quando o professor cadastrar materiais nesta categoria, eles aparecerão aqui.'
          }
          acao={
            ehProfessor ? (
              <Button onClick={abrirNovo}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Novo material
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {materiaisFiltrados.map((mat, idx) => {
            const IconeCat = iconeCategoria(mat.categoria);
            const IconeTipo = iconeTipoConteudo(mat.tipoConteudo);
            const tamanho = formatarTamanhoBytes(mat.tamanhoBytes);
            const ehLink = mat.tipoConteudo === 'LINK';
            const podeSubir = idx > 0;
            const podeDescer = idx < materiaisFiltrados.length - 1;
            const ocupandoEste = reordenandoId === mat.id;

            return (
              <article
                key={mat.id}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden flex flex-col shadow-[var(--shadow-sm)]"
              >
                <div className="aspect-video w-full bg-[var(--color-surface-muted)] overflow-hidden border-b border-[var(--color-border)]">
                  <MaterialPreview material={mat} />
                </div>

                <div className="p-4 flex flex-col gap-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)] px-2.5 py-1 text-xs font-semibold">
                      <IconeCat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{rotuloCategoriaMaterial(mat.categoria)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text)] px-2.5 py-1 text-xs font-semibold border border-[var(--color-border)]">
                      <IconeTipo className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{rotuloTipoConteudoMaterial(mat.tipoConteudo)}</span>
                    </span>
                    {ehProfessor && (
                      <span className="ml-auto text-xs font-bold text-[var(--color-text-muted)] tabular-nums">
                        #{mat.ordem}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <h2 className="text-base font-bold text-[var(--color-text)] leading-snug">
                      {mat.titulo}
                    </h2>
                    {mat.descricao?.trim() && (
                      <MarkdownRenderer content={mat.descricao} variant="compact" />
                    )}
                  </div>

                  {(mat.nomeArquivo || tamanho) && (
                    <div className="text-xs text-[var(--color-text-muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 border-t border-[var(--color-border)]">
                      {mat.nomeArquivo && (
                        <span className="font-medium text-[var(--color-text)] truncate max-w-full" title={mat.nomeArquivo}>
                          {mat.nomeArquivo}
                        </span>
                      )}
                      {tamanho && (
                        <span className="tabular-nums shrink-0">{mat.nomeArquivo ? `· ${tamanho}` : tamanho}</span>
                      )}
                    </div>
                  )}

                  <div className="pt-1 flex flex-col gap-2">
                    <Button
                      variant={ehLink ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => abrirMaterial(mat)}
                      className="w-full"
                    >
                      {ehLink ? (
                        <>
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          <span>Abrir link</span>
                        </>
                      ) : (
                        <>
                          <IconeTipo className="w-4 h-4" aria-hidden="true" />
                          <span>
                            {`Abrir ${rotuloTipoConteudoMaterial(mat.tipoConteudo)}`}
                          </span>
                        </>
                      )}
                    </Button>

                    {ehProfessor && (
                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[var(--color-border)]">
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={!podeSubir || Boolean(reordenandoId)}
                            loading={ocupandoEste}
                            onClick={() => void moverMaterial(mat, -1)}
                            aria-label={`Mover ${mat.titulo} para cima`}
                            title="Mover para cima"
                          >
                            <ArrowUp className="w-4 h-4" aria-hidden="true" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={!podeDescer || Boolean(reordenandoId)}
                            onClick={() => void moverMaterial(mat, 1)}
                            aria-label={`Mover ${mat.titulo} para baixo`}
                            title="Mover para baixo"
                          >
                            <ArrowDown className="w-4 h-4" aria-hidden="true" />
                          </Button>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => abrirEditar(mat)}
                            aria-label={`Editar ${mat.titulo}`}
                          >
                            <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setRemoverAlvo(mat)}
                            aria-label={`Excluir ${mat.titulo}`}
                          >
                            <Trash2 className="w-4 h-4 text-[var(--color-error)]" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {ehProfessor && (
        <>
          <MaterialFormDialog
            open={modalFormAberto}
            onOpenChange={setModalFormAberto}
            material={editando}
            proximaOrdem={proximaOrdem}
            aoSalvar={(_salvo, eraEdicao) => {
              mostrarToast(
                eraEdicao ? 'Material atualizado com sucesso.' : 'Material cadastrado com sucesso.',
                'sucesso'
              );
              void carregar();
            }}
          />

          <ReconciliarDialog
            open={modalReconciliarAberto}
            onOpenChange={setModalReconciliarAberto}
            aoConcluir={(msg) => mostrarToast(msg, 'sucesso')}
          />

          <Dialog
            open={Boolean(removerAlvo)}
            onOpenChange={(o) => {
              if (!removendo && !o) setRemoverAlvo(null);
            }}
            title={`Excluir "${removerAlvo?.titulo ?? ''}"?`}
            description="Este material será removido permanentemente e deixará de aparecer no catálogo."
          >
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setRemoverAlvo(null)} disabled={removendo}>
                Cancelar
              </Button>
              <Button variant="danger" loading={removendo} onClick={() => void confirmarRemover()}>
                Excluir material
              </Button>
            </div>
          </Dialog>
        </>
      )}
    </div>
  );
}
