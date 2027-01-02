import React, { useCallback, useEffect, useState } from 'react';
import { Award, Edit, Plus, UserCheck } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAtualizarBadge,
  apiBadgesDoAluno,
  apiConcederBadge,
  apiCriarBadge,
  apiListarAlunos,
  apiListarBadges,
  apiRemoverBadge,
} from '../api/endpoints';
import type {
  AlunoResumo,
  AtualizarBadgeRequest,
  Badge,
  PerfilBadgeItem,
} from '../api/tipos';
import { BadgesGrid } from '../components/ui/BadgesGrid';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Select, TextArea, TextField } from '../components/ui/FormFields';
import { ImageUploadField } from '../components/ui/ImageUploadField';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { validarUrlFoto } from '../utils/formatters';

export function BadgesPage() {
  const { mostrarToast } = useToast();

  const [badges, setBadges] = useState<Badge[]>([]);
  const [alunos, setAlunos] = useState<AlunoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Modal Criar / Editar Badge
  const [modalBadge, setModalBadge] = useState(false);
  const [editando, setEditando] = useState<Badge | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [imagemUrl, setImagemUrl] = useState('');
  const [erroForm, setErroForm] = useState<string | null>(null);

  // Conceder e gerenciar badges do aluno selecionado
  const [alunoSelId, setAlunoSelId] = useState('');
  const [badgeConcederId, setBadgeConcederId] = useState('');
  const [badgesDoAluno, setBadgesDoAluno] = useState<PerfilBadgeItem[]>([]);
  const [carregandoAluno, setCarregandoAluno] = useState(false);
  const [erroAluno, setErroAluno] = useState<string | null>(null);
  const [badgeRemover, setBadgeRemover] = useState<PerfilBadgeItem | null>(null);

  const carregarBase = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [listaBadges, listaAlunos] = await Promise.all([
        apiListarBadges(),
        apiListarAlunos({ ativo: 'true', page: 0, size: 100 }),
      ]);
      setBadges(listaBadges);
      setAlunos(listaAlunos.content);
      setBadgeConcederId((atual) =>
        atual && listaBadges.some((b) => b.id === atual) ? atual : (listaBadges[0]?.id ?? '')
      );
      setAlunoSelId((atual) =>
        atual && listaAlunos.content.some((a) => a.id === atual)
          ? atual
          : (listaAlunos.content[0]?.id ?? '')
      );
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarBase();
  }, [carregarBase]);

  const carregarBadgesAluno = useCallback(async (id: string) => {
    if (!id) return;
    setCarregandoAluno(true);
    setErroAluno(null);
    try {
      const lista = await apiBadgesDoAluno(id);
      setBadgesDoAluno(lista);
    } catch (err) {
      setBadgesDoAluno([]);
      setErroAluno(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setCarregandoAluno(false);
    }
  }, []);

  useEffect(() => {
    if (alunoSelId) {
      void carregarBadgesAluno(alunoSelId);
    }
  }, [alunoSelId, carregarBadgesAluno]);

  function abrirNovoBadge() {
    setEditando(null);
    setNome('');
    setDescricao('');
    setImagemUrl('');
    setErroForm(null);
    setModalBadge(true);
  }

  function abrirEditarBadge(b: Badge) {
    setEditando(b);
    setNome(b.nome);
    setDescricao(b.descricao ?? '');
    setImagemUrl(b.imagemUrl ?? '');
    setErroForm(null);
    setModalBadge(true);
  }

  const ehSistema = editando?.tipo === 'SISTEMA';

  async function salvarBadge(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);
    const nomeLimpo = nome.trim();
    const descricaoLimpa = descricao.trim();
    const imgLimpa = imagemUrl.trim();

    if (!ehSistema) {
      if (!nomeLimpo) {
        setErroForm('Informe o nome do badge.');
        return;
      }
      if (nomeLimpo.length > 60) {
        setErroForm('O nome do badge deve ter no máximo 60 caracteres.');
        return;
      }
      if (descricaoLimpa.length > 255) {
        setErroForm('A descrição deve ter no máximo 255 caracteres.');
        return;
      }
    }

    if (!imgLimpa || !validarUrlFoto(imgLimpa)) {
      setErroForm('Informe uma imagem válida com URL HTTPS de até 255 caracteres.');
      return;
    }

    setOcupado(true);
    try {
      if (editando) {
        const payload: AtualizarBadgeRequest = ehSistema
          ? { imagemUrl: imgLimpa }
          : {
              nome: nomeLimpo,
              descricao: descricaoLimpa || null,
              imagemUrl: imgLimpa,
            };
        await apiAtualizarBadge(editando.id, payload);
        mostrarToast('Badge atualizado.', 'sucesso');
      } else {
        await apiCriarBadge({
          nome: nomeLimpo,
          descricao: descricaoLimpa || null,
          imagemUrl: imgLimpa,
        });
        mostrarToast('Badge criado.', 'sucesso');
      }
      setModalBadge(false);
      await carregarBase();
      if (alunoSelId) {
        await carregarBadgesAluno(alunoSelId);
      }
    } catch (err) {
      setErroForm(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setOcupado(false);
    }
  }

  async function concederBadge(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoSelId || !badgeConcederId) return;
    setOcupado(true);
    try {
      await apiConcederBadge(alunoSelId, badgeConcederId);
      mostrarToast('Badge concedido ao aluno.', 'sucesso');
      await carregarBadgesAluno(alunoSelId);
    } catch (err) {
      mostrarToast(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO'),
        'erro'
      );
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarRemoverBadge() {
    if (!alunoSelId || !badgeRemover) return;
    setOcupado(true);
    try {
      await apiRemoverBadge(alunoSelId, badgeRemover.id);
      const aluno = alunos.find((a) => a.id === alunoSelId);
      mostrarToast(
        `Badge removido de @${aluno?.nomeUsuario ?? 'aluno'}. Ele não volta sozinho; você pode concedê-lo de novo.`,
        'sucesso'
      );
      setBadgeRemover(null);
      await carregarBadgesAluno(alunoSelId);
    } catch (err) {
      mostrarToast(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO'),
        'erro'
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Badges"
        subtitulo="Crie badges personalizados, conceda manualmente e gerencie conquistas dos alunos"
        acoes={
          <Button onClick={abrirNovoBadge}>
            <Plus className="w-4 h-4" />
            Novo badge
          </Button>
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregarBase} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Catálogo */}
          <section className="lg:col-span-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--color-text)]">Catálogo de badges</h2>
            {badges.length === 0 ? (
              <EmptyState
                icone={Award}
                titulo="Nenhum badge cadastrado"
                descricao="Crie o primeiro badge para premiar conquistas especiais."
                acao={
                  <Button onClick={abrirNovoBadge}>
                    <Plus className="w-4 h-4" />
                    Novo badge
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] overflow-hidden flex items-center justify-center shrink-0">
                        {b.imagemUrl ? (
                          <img
                            src={b.imagemUrl}
                            alt={b.nome}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Award className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-[var(--color-text)] truncate">
                            {b.nome}
                          </p>
                          <span className="rounded-[var(--radius-sm)] bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-text)] px-1.5 py-0.5 text-[10px] font-semibold">
                            {b.tipo === 'SISTEMA' ? 'Sistema' : 'Personalizado'}
                          </span>
                        </div>
                        {b.descricao && (
                          <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">
                            {b.descricao}
                          </p>
                        )}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => abrirEditarBadge(b)}
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Editar
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Conceder / Remover de aluno */}
          <section className="lg:col-span-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 space-y-5 shadow-[var(--shadow-sm)]">
            <h2 className="text-lg font-bold text-[var(--color-text)] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
              Badges por aluno
            </h2>

            {alunos.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                Cadastre pelo menos um aluno ativo para conceder ou remover badges.
              </p>
            ) : (
              <>
                <form onSubmit={concederBadge} className="space-y-4">
                  <Select
                    label="Aluno"
                    value={alunoSelId}
                    onChange={(e) => setAlunoSelId(e.target.value)}
                    options={alunos.map((a) => ({
                      value: a.id,
                      label: `${a.nome} (@${a.nomeUsuario})`,
                    }))}
                  />
                  <Select
                    label="Badge para conceder"
                    value={badgeConcederId}
                    onChange={(e) => setBadgeConcederId(e.target.value)}
                    options={
                      badges.length > 0
                        ? badges.map((b) => ({ value: b.id, label: b.nome }))
                        : [{ value: '', label: 'Nenhum badge cadastrado' }]
                    }
                  />
                  <Button
                    type="submit"
                    loading={ocupado}
                    disabled={badges.length === 0}
                  >
                    <Award className="w-4 h-4" />
                    Conceder badge
                  </Button>
                </form>

                <div className="pt-4 border-t border-[var(--color-border)] space-y-3">
                  <h3 className="text-sm font-bold text-[var(--color-text)]">
                    Badges atuais deste aluno
                  </h3>
                  {carregandoAluno ? (
                    <SkeletonLista quantidade={2} />
                  ) : erroAluno ? (
                    <ErrorState
                      mensagem={erroAluno}
                      aoTentarNovamente={() => void carregarBadgesAluno(alunoSelId)}
                    />
                  ) : (
                    <BadgesGrid
                      badges={badgesDoAluno}
                      podeRemover
                      onRemoverBadge={(b) => setBadgeRemover(b)}
                    />
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Modal Criar/Editar Badge */}
      <Dialog
        open={modalBadge}
        onOpenChange={(o) => !ocupado && setModalBadge(o)}
        title={editando ? 'Editar badge' : 'Novo badge'}
        description={
          ehSistema
            ? 'Este é um badge automático do sistema: apenas a imagem pode ser alterada.'
            : undefined
        }
      >
        <form onSubmit={salvarBadge} className="flex flex-col gap-4">
          <TextField
            label="Nome do badge"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            disabled={ehSistema}
            required={!ehSistema}
            maxLength={60}
            hint={ehSistema ? undefined : `${nome.length} / 60 caracteres`}
          />
          <TextArea
            label="Descrição (opcional)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            disabled={ehSistema}
            maxLength={255}
            hint={ehSistema ? undefined : `${descricao.length} / 255 caracteres`}
          />
          <ImageUploadField
            label="Ícone / Imagem do badge"
            valorUrl={imagemUrl}
            onChangeUrl={setImagemUrl}
          />
          <TextField
            label="Ou informe a URL HTTPS da imagem"
            type="url"
            value={imagemUrl}
            onChange={(e) => setImagemUrl(e.target.value)}
            placeholder="https://..."
            maxLength={255}
            required
            hint="Obrigatória: URL iniciada por https:// com até 255 caracteres."
          />
          {erroForm && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroForm}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalBadge(false)} disabled={ocupado}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Salvar
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Confirmar Remoção de Badge */}
      <Dialog
        open={Boolean(badgeRemover)}
        onOpenChange={(o) => !o && !ocupado && setBadgeRemover(null)}
        title={`Remover badge "${badgeRemover?.nome ?? ''}"?`}
        description="Ele não volta sozinho; você pode concedê-lo de novo quando quiser."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setBadgeRemover(null)} disabled={ocupado}>
            Cancelar
          </Button>
          <Button variant="danger" loading={ocupado} onClick={confirmarRemoverBadge}>
            Remover badge
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
