import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit,
  ImageOff,
  ImagePlus,
  KeyRound,
  LogOut,
  Plus,
  SearchX,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAlterarAtivoAluno,
  apiAtualizarAluno,
  apiCriarAluno,
  apiEncerrarSessoesAluno,
  apiEnviarFotoAluno,
  apiListarAlunos,
  apiRemoverFotoAluno,
  apiSenhaTemporariaAluno,
} from '../api/endpoints';
import type { AlunoResumo, Pagina } from '../api/tipos';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { Dialog } from '../components/ui/Dialog';
import { DateFieldBR, PasswordField, TextArea, TextField } from '../components/ui/FormFields';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { ehDataIsoValida, formatarDataCalendario, validarNomeUsuario } from '../utils/formatters';
import { ErroImagemLocal, reduzirImagemParaUpload } from '../utils/imageResize';

export function AlunosPage() {
  const { mostrarToast } = useToast();

  const [busca, setBusca] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState<'true' | 'false' | ''>('true');
  const [pagina, setPagina] = useState(0);
  const [dados, setDados] = useState<Pagina<AlunoResumo> | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Modal Novo Aluno
  const [modalNovo, setModalNovo] = useState(false);
  const [novoUsuario, setNovoUsuario] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novoNascimento, setNovoNascimento] = useState('');
  const [novaSenhaTemp, setNovaSenhaTemp] = useState('');
  const [erroNovo, setErroNovo] = useState<string | null>(null);

  // Modal Editar Aluno
  const fotoEditInputRef = useRef<HTMLInputElement | null>(null);
  const [editando, setEditando] = useState<AlunoResumo | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editNascimento, setEditNascimento] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editFotoUrl, setEditFotoUrl] = useState<string | null>(null);
  const [enviandoFotoEdit, setEnviandoFotoEdit] = useState(false);
  const [erroFotoEdit, setErroFotoEdit] = useState<string | null>(null);

  // Modal Senha Temporária
  const [alunoSenha, setAlunoSenha] = useState<AlunoResumo | null>(null);
  const [senhaTempReset, setSenhaTempReset] = useState('');

  // Modal Confirmação Desativar / Reativar
  const [alunoAlternarAtivo, setAlunoAlternarAtivo] = useState<AlunoResumo | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await apiListarAlunos({
        q: busca.trim() || undefined,
        ativo: filtroAtivo === '' ? undefined : filtroAtivo,
        page: pagina,
        size: 20,
      });
      setDados(res);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [busca, filtroAtivo, pagina]);

  useEffect(() => {
    const t = window.setTimeout(carregar, 250);
    return () => window.clearTimeout(t);
  }, [carregar]);

  function tratarErro(err: unknown) {
    if (err instanceof ErroApiException) {
      mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
    } else {
      mostrarToast(formatarMensagemErro('ERRO_INTERNO'), 'erro');
    }
  }

  async function aoCriarAluno(e: React.FormEvent) {
    e.preventDefault();
    setErroNovo(null);

    if (!validarNomeUsuario(novoUsuario.trim())) {
      setErroNovo('Nome de usuário inválido (3 a 30 caracteres: letras, números, . _ -).');
      return;
    }
    if (!novoNome.trim() || novoNome.trim().length > 100) {
      setErroNovo('Informe o nome completo (até 100 caracteres).');
      return;
    }
    if (!ehDataIsoValida(novoNascimento)) {
      setErroNovo('Informe uma data de nascimento válida no formato dd/mm/aaaa.');
      return;
    }
    if (novaSenhaTemp.length < 8 || novaSenhaTemp.length > 72) {
      setErroNovo('A senha temporária deve ter entre 8 e 72 caracteres.');
      return;
    }

    setOcupado(true);
    try {
      await apiCriarAluno({
        nomeUsuario: novoUsuario.trim(),
        nome: novoNome.trim(),
        dataNascimento: novoNascimento,
        senhaTemporaria: novaSenhaTemp,
      });
      mostrarToast('Aluno cadastrado.', 'sucesso');
      setModalNovo(false);
      setNovoUsuario('');
      setNovoNome('');
      setNovoNascimento('');
      setNovaSenhaTemp('');
      await carregar();
    } catch (err) {
      setErroNovo(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setOcupado(false);
    }
  }

  async function aoSalvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    if (!editando) return;
    if (!ehDataIsoValida(editNascimento)) {
      mostrarToast('Informe uma data de nascimento válida no formato dd/mm/aaaa.', 'erro');
      return;
    }
    setOcupado(true);
    try {
      await apiAtualizarAluno(editando.id, {
        nome: editNome.trim(),
        dataNascimento: editNascimento,
        bio: editBio.trim() || null,
      });
      mostrarToast('Dados do aluno atualizados.', 'sucesso');
      setEditando(null);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoRedefinirSenha(e: React.FormEvent) {
    e.preventDefault();
    if (!alunoSenha) return;
    if (senhaTempReset.length < 8 || senhaTempReset.length > 72) {
      mostrarToast('A senha temporária deve ter entre 8 e 72 caracteres.', 'erro');
      return;
    }
    setOcupado(true);
    try {
      await apiSenhaTemporariaAluno(alunoSenha.id, senhaTempReset);
      mostrarToast('Nova senha temporária definida.', 'sucesso');
      setAlunoSenha(null);
      setSenhaTempReset('');
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarAlternarAtivo() {
    if (!alunoAlternarAtivo) return;
    setOcupado(true);
    try {
      await apiAlterarAtivoAluno(alunoAlternarAtivo.id, !alunoAlternarAtivo.ativo);
      mostrarToast(
        alunoAlternarAtivo.ativo ? 'Aluno desativado.' : 'Aluno reativado.',
        'sucesso'
      );
      setAlunoAlternarAtivo(null);
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoEncerrarSessoes(aluno: AlunoResumo) {
    setOcupado(true);
    try {
      await apiEncerrarSessoesAluno(aluno.id);
      mostrarToast(`Sessões de @${aluno.nomeUsuario} encerradas.`, 'sucesso');
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoRemoverFoto(aluno: AlunoResumo) {
    setOcupado(true);
    try {
      await apiRemoverFotoAluno(aluno.id);
      mostrarToast('Foto removida.', 'sucesso');
      await carregar();
    } catch (err) {
      tratarErro(err);
    } finally {
      setOcupado(false);
    }
  }

  async function aoEnviarFotoEdit(arquivo: File) {
    if (!editando) return;
    setEnviandoFotoEdit(true);
    setErroFotoEdit(null);
    try {
      const reduzida = await reduzirImagemParaUpload(arquivo, 512);
      const res = await apiEnviarFotoAluno(editando.id, reduzida);
      const novaUrl = res?.fotoUrl ?? null;
      setEditFotoUrl(novaUrl);
      setEditando((prev) => (prev ? { ...prev, fotoUrl: novaUrl } : prev));
      mostrarToast('Foto do aluno atualizada.', 'sucesso');
      await carregar();
    } catch (err) {
      const mensagem =
        err instanceof ErroImagemLocal
          ? formatarMensagemErro(err.codigo)
          : err instanceof ErroApiException
            ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
            : formatarMensagemErro('ERRO_INTERNO');
      setErroFotoEdit(mensagem);
      mostrarToast(mensagem, 'erro');
    } finally {
      setEnviandoFotoEdit(false);
    }
  }

  async function aoRemoverFotoEdit() {
    if (!editando) return;
    setEnviandoFotoEdit(true);
    setErroFotoEdit(null);
    try {
      await apiRemoverFotoAluno(editando.id);
      setEditFotoUrl(null);
      setEditando((prev) => (prev ? { ...prev, fotoUrl: null } : prev));
      mostrarToast('Foto removida.', 'sucesso');
      await carregar();
    } catch (err) {
      const mensagem =
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO');
      setErroFotoEdit(mensagem);
      mostrarToast(mensagem, 'erro');
    } finally {
      setEnviandoFotoEdit(false);
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Alunos"
        subtitulo={dados ? `${dados.totalElements} aluno(s) encontrado(s)` : undefined}
        acoes={
          <Button onClick={() => setModalNovo(true)}>
            <Plus className="w-4 h-4" />
            Novo aluno
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div className="w-full sm:max-w-sm">
          <TextField
            label="Buscar aluno"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setPagina(0);
            }}
            placeholder="Nome ou nome de usuário"
          />
        </div>

        <Chips
          ariaLabel="Filtrar situação do aluno"
          value={filtroAtivo}
          onChange={(v) => {
            setFiltroAtivo(v as 'true' | 'false' | '');
            setPagina(0);
          }}
          options={[
            { value: 'true', label: 'Ativos' },
            { value: 'false', label: 'Inativos' },
            { value: '', label: 'Todos' },
          ]}
        />
      </div>

      {carregando ? (
        <SkeletonLista quantidade={5} />
      ) : erro || !dados ? (
        <ErrorState
          mensagem={erro ?? formatarMensagemErro('ERRO_INTERNO')}
          aoTentarNovamente={carregar}
        />
      ) : dados.content.length === 0 ? (
        (() => {
          const temFiltro = Boolean(busca.trim()) || filtroAtivo !== 'true';
          return (
            <EmptyState
              icone={temFiltro ? SearchX : Users}
              titulo={
                temFiltro
                  ? 'Nenhum aluno encontrado com esses filtros'
                  : 'Nenhum aluno ativo cadastrado'
              }
              descricao={
                temFiltro
                  ? 'Tente ajustar o termo de busca ou o filtro de situação.'
                  : 'Cadastre o primeiro aluno para começar o acompanhamento da turma.'
              }
              acao={
                temFiltro ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setBusca('');
                      setFiltroAtivo('true');
                      setPagina(0);
                    }}
                  >
                    Limpar filtros
                  </Button>
                ) : (
                  <Button onClick={() => setModalNovo(true)}>
                    <Plus className="w-4 h-4" />
                    Novo aluno
                  </Button>
                )
              }
              acaoSecundaria={
                temFiltro ? (
                  <Button onClick={() => setModalNovo(true)}>
                    <Plus className="w-4 h-4" />
                    Novo aluno
                  </Button>
                ) : undefined
              }
            />
          );
        })()
      ) : (
        <div className="flex flex-col gap-3">
          {dados.content.map((aluno) => (
            <div
              key={aluno.id}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar fotoUrl={aluno.fotoUrl} nomeOuUsuario={aluno.nomeUsuario} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/alunos/${aluno.id}`}
                      className="text-base font-bold text-[var(--color-primary)] hover:underline truncate"
                    >
                      {aluno.nome}
                    </Link>
                    {!aluno.ativo && <StatusBadge status="INATIVO" />}
                  </div>
                  <p className="text-sm text-[var(--color-text-muted)] truncate">
                    @{aluno.nomeUsuario} · Nasc.: {formatarDataCalendario(aluno.dataNascimento)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link to={`/alunos/${aluno.id}`}>
                  <Button size="sm" variant="outline">
                    Ver ficha
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={ocupado}
                  onClick={() => {
                    setEditando(aluno);
                    setEditNome(aluno.nome);
                    setEditNascimento(aluno.dataNascimento);
                    setEditBio(aluno.bio ?? '');
                    setEditFotoUrl(aluno.fotoUrl);
                    setErroFotoEdit(null);
                  }}
                >
                  <Edit className="w-3.5 h-3.5" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={ocupado}
                  onClick={() => {
                    setAlunoSenha(aluno);
                    setSenhaTempReset('');
                  }}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Senha temp.
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={ocupado}
                  onClick={() => aoEncerrarSessoes(aluno)}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Encerrar sessões
                </Button>
                {aluno.fotoUrl && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={ocupado}
                    onClick={() => aoRemoverFoto(aluno)}
                  >
                    <ImageOff className="w-3.5 h-3.5" />
                    Remover foto
                  </Button>
                )}
                <Button
                  size="sm"
                  variant={aluno.ativo ? 'ghost' : 'secondary'}
                  disabled={ocupado}
                  onClick={() => setAlunoAlternarAtivo(aluno)}
                >
                  {aluno.ativo ? (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      Desativar
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      Reativar
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}

          {dados.totalPages > 1 && (
            <div className="flex items-center justify-between pt-3">
              <Button
                variant="outline"
                size="sm"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => Math.max(0, p - 1))}
              >
                Anterior
              </Button>
              <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                Página {dados.page + 1} de {dados.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={Boolean(dados.last)}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Modal Novo Aluno */}
      <Dialog
        open={modalNovo}
        onOpenChange={setModalNovo}
        title="Cadastrar novo aluno"
        description="O aluno precisará trocar a senha temporária no primeiro acesso."
      >
        <form onSubmit={aoCriarAluno} className="flex flex-col gap-4">
          <TextField
            label="Nome de usuário"
            value={novoUsuario}
            onChange={(e) => setNovoUsuario(e.target.value)}
            placeholder="ex: pedro.silva"
            hint="3 a 30 caracteres (letras, números, . _ -)"
            required
          />
          <TextField
            label="Nome completo"
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
            required
          />
          <DateFieldBR
            label="Data de nascimento"
            value={novoNascimento}
            onChange={setNovoNascimento}
            required
          />
          <PasswordField
            label="Senha temporária"
            value={novaSenhaTemp}
            onChange={(e) => setNovaSenhaTemp(e.target.value)}
            hint="8 a 72 caracteres"
            required
          />
          {erroNovo && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroNovo}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalNovo(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Cadastrar
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Editar Aluno */}
      <Dialog
        open={Boolean(editando)}
        onOpenChange={(v) => {
          if (!v && !ocupado && !enviandoFotoEdit) {
            setEditando(null);
            setErroFotoEdit(null);
          }
        }}
        title={`Editar @${editando?.nomeUsuario ?? ''}`}
      >
        <form onSubmit={aoSalvarEdicao} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-[var(--color-text)]">Foto do aluno</span>
            <div className="flex flex-wrap items-center gap-3">
              <Avatar
                fotoUrl={editFotoUrl}
                nomeOuUsuario={editando?.nomeUsuario ?? ''}
                size="lg"
              />
              <input
                ref={fotoEditInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const arq = e.target.files?.[0];
                  e.target.value = '';
                  if (arq) void aoEnviarFotoEdit(arq);
                }}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  loading={enviandoFotoEdit}
                  disabled={ocupado}
                  onClick={() => fotoEditInputRef.current?.click()}
                >
                  <ImagePlus className="w-4 h-4" />
                  {editFotoUrl ? 'Trocar foto' : 'Enviar foto'}
                </Button>
                {editFotoUrl && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={ocupado || enviandoFotoEdit}
                    onClick={() => void aoRemoverFotoEdit()}
                  >
                    <ImageOff className="w-4 h-4" />
                    Remover foto
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              JPEG, PNG ou WebP até 5 MB (redução automática para 512 px).
            </p>
            {erroFotoEdit && (
              <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
                {erroFotoEdit}
              </p>
            )}
          </div>
          <TextField
            label="Nome completo"
            value={editNome}
            onChange={(e) => setEditNome(e.target.value)}
            required
          />
          <DateFieldBR
            label="Data de nascimento"
            value={editNascimento}
            onChange={setEditNascimento}
            required
          />
          <TextArea
            label="Bio (opcional)"
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
            maxLength={300}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={ocupado || enviandoFotoEdit}
              onClick={() => {
                setEditando(null);
                setErroFotoEdit(null);
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado} disabled={enviandoFotoEdit}>
              Salvar
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Senha Temporária */}
      <Dialog
        open={Boolean(alunoSenha)}
        onOpenChange={(v) => !v && setAlunoSenha(null)}
        title={`Nova senha temporária para @${alunoSenha?.nomeUsuario ?? ''}`}
        description="O aluno será obrigado a definir outra senha ao entrar."
      >
        <form onSubmit={aoRedefinirSenha} className="flex flex-col gap-4">
          <PasswordField
            label="Nova senha temporária"
            value={senhaTempReset}
            onChange={(e) => setSenhaTempReset(e.target.value)}
            hint="8 a 72 caracteres"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAlunoSenha(null)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Definir senha
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Modal Confirmar Desativar / Reativar */}
      <Dialog
        open={Boolean(alunoAlternarAtivo)}
        onOpenChange={(v) => !v && setAlunoAlternarAtivo(null)}
        title={
          alunoAlternarAtivo?.ativo
            ? `Desativar @${alunoAlternarAtivo.nomeUsuario}?`
            : `Reativar @${alunoAlternarAtivo?.nomeUsuario ?? ''}?`
        }
        description={
          alunoAlternarAtivo?.ativo
            ? 'O aluno deixará de entrar e aparecerá como "Jovem que não frequenta a EBD" no ranking.'
            : 'O aluno voltará a aparecer nas aulas e poderá entrar normalmente.'
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setAlunoAlternarAtivo(null)} disabled={ocupado}>
            Cancelar
          </Button>
          <Button
            variant={alunoAlternarAtivo?.ativo ? 'danger' : 'secondary'}
            loading={ocupado}
            onClick={confirmarAlternarAtivo}
          >
            {alunoAlternarAtivo?.ativo ? 'Confirmar desativação' : 'Confirmar reativação'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
