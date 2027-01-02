import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle, Edit, Plus, ShoppingBag } from 'lucide-react';
import { ErroApiException } from '../api/cliente';
import {
  apiAtualizarProduto,
  apiCriarProduto,
  apiListarProdutos,
} from '../api/endpoints';
import type { Produto, TipoProduto } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Select, TextArea, TextField } from '../components/ui/FormFields';
import { ImageUploadField } from '../components/ui/ImageUploadField';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { formatarMensagemErro } from '../mensagens';
import { formatarNumeroInteiro, validarUrlHttps } from '../utils/formatters';

export function ProdutosPage() {
  const { mostrarToast } = useToast();
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Produto | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [tipo, setTipo] = useState<TipoProduto>('FISICO');
  const [precoTexto, setPrecoTexto] = useState('');
  const [imagemUrl, setImagemUrl] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [erroForm, setErroForm] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await apiListarProdutos({ incluirInativos: true }, true);
      setProdutos(lista);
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
    void carregar();
  }, [carregar]);

  function abrirNovo() {
    setEditando(null);
    setNome('');
    setDescricao('');
    setTipo('FISICO');
    setPrecoTexto('');
    setImagemUrl('');
    setAtivo(true);
    setErroForm(null);
    setModalAberto(true);
  }

  function abrirEditar(p: Produto) {
    setEditando(p);
    setNome(p.nome);
    setDescricao(p.descricao ?? '');
    setTipo(p.tipo);
    setPrecoTexto(p.precoDracmas !== null ? String(p.precoDracmas) : '');
    setImagemUrl(p.imagemUrl ?? '');
    setAtivo(p.ativo);
    setErroForm(null);
    setModalAberto(true);
  }

  async function aoSalvar(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);

    if (!nome.trim()) {
      setErroForm('Informe o nome do produto.');
      return;
    }

    const urlTrim = imagemUrl.trim();
    if (tipo === 'DIGITAL' && !urlTrim) {
      setErroForm('Produto digital precisa de uma imagem: ela é o fundo do perfil.');
      return;
    }
    if (urlTrim && !validarUrlHttps(urlTrim)) {
      setErroForm('A URL da imagem precisa começar com https:// e ter no máximo 500 caracteres.');
      return;
    }

    const preco = precoTexto.trim() === '' ? null : Number(precoTexto);
    if (preco !== null && (!Number.isInteger(preco) || preco < 0)) {
      setErroForm(
        'O preço deve ser um número inteiro maior ou igual a 0, ou vazio para "Em breve".'
      );
      return;
    }

    setOcupado(true);
    try {
      if (editando) {
        await apiAtualizarProduto(editando.id, {
          nome: nome.trim(),
          descricao: descricao.trim() || undefined,
          precoDracmas: preco,
          imagemUrl: urlTrim || null,
          ativo,
        });
        mostrarToast('Produto atualizado.', 'sucesso');
      } else {
        await apiCriarProduto({
          nome: nome.trim(),
          descricao: descricao.trim() || undefined,
          tipo,
          precoDracmas: preco,
          imagemUrl: urlTrim || null,
        });
        mostrarToast('Produto cadastrado.', 'sucesso');
      }
      setModalAberto(false);
      await carregar();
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

  async function aoAlternarAtivo(p: Produto) {
    setOcupado(true);
    try {
      await apiAtualizarProduto(p.id, {
        nome: p.nome,
        descricao: p.descricao ?? undefined,
        precoDracmas: p.precoDracmas,
        imagemUrl: p.imagemUrl,
        ativo: !p.ativo,
      });
      mostrarToast(p.ativo ? 'Produto desativado.' : 'Produto reativado.', 'sucesso');
      await carregar();
    } catch (err) {
      if (err instanceof ErroApiException) {
        mostrarToast(formatarMensagemErro(err.codigo, err.detalhes, err.message), 'erro');
      }
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Produtos e backgrounds"
        subtitulo="Cadastre recompensas físicas ou digitais (fundos de perfil)"
        acoes={
          <Button onClick={abrirNovo}>
            <Plus className="w-4 h-4" />
            Novo produto
          </Button>
        }
      />

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : produtos.length === 0 ? (
        <EmptyState
          icone={ShoppingBag}
          titulo="Nenhum produto cadastrado"
          descricao="Adicione itens físicos ou digitais ao catálogo para que os alunos possam visualizar na loja."
          acao={
            <Button onClick={abrirNovo}>
              <Plus className="w-4 h-4" />
              Novo produto
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {produtos.map((p) => (
            <div
              key={p.id}
              className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-sm)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                {p.imagemUrl ? (
                  <img
                    src={p.imagemUrl}
                    alt={p.nome}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-[var(--radius-md)] object-cover border border-[var(--color-border)] shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5 text-[var(--color-text-muted)]" aria-hidden="true" />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-[var(--color-text)]">{p.nome}</h3>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      · {p.tipo === 'DIGITAL' ? 'Digital (Fundo)' : 'Físico'}
                    </span>
                    {!p.ativo && <StatusBadge status="INATIVO" />}
                  </div>
                  <p className="text-sm text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                    {p.situacaoPreco === 'COM_PRECO' && p.precoDracmas !== null
                      ? `${formatarNumeroInteiro(p.precoDracmas)} dracmas`
                      : p.situacaoPreco === 'GRATUITO'
                        ? 'Gratuito'
                        : 'Em breve'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={ocupado} onClick={() => abrirEditar(p)}>
                  <Edit className="w-3.5 h-3.5" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant={p.ativo ? 'ghost' : 'secondary'}
                  disabled={ocupado}
                  onClick={() => aoAlternarAtivo(p)}
                >
                  {p.ativo ? (
                    <>
                      <Ban className="w-3.5 h-3.5" />
                      Desativar
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" />
                      Reativar
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={modalAberto}
        onOpenChange={setModalAberto}
        title={editando ? 'Editar produto' : 'Novo produto'}
      >
        <form onSubmit={aoSalvar} className="flex flex-col gap-4">
          <TextField
            label="Nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />

          {!editando ? (
            <Select
              label="Tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoProduto)}
              options={[
                { value: 'FISICO', label: 'Físico' },
                { value: 'DIGITAL', label: 'Digital (fundo de perfil — exige imagem)' },
              ]}
            />
          ) : (
            <p className="text-xs text-[var(--color-text-muted)]">
              Tipo: <strong>{tipo === 'DIGITAL' ? 'Digital (fundo de perfil)' : 'Físico'}</strong>{' '}
              (não pode ser alterado após criar).
            </p>
          )}

          <TextField
            label="Preço em dracmas (opcional)"
            type="number"
            min={0}
            step={1}
            value={precoTexto}
            onChange={(e) => setPrecoTexto(e.target.value)}
            hint="Deixe vazio para 'Em breve' ou informe 0 para 'Gratuito'."
          />

          <ImageUploadField
            label={
              tipo === 'DIGITAL'
                ? 'Imagem / fundo do perfil (obrigatória)'
                : 'Imagem do produto (opcional)'
            }
            valorUrl={imagemUrl}
            onChangeUrl={setImagemUrl}
          />

          <TextField
            label="Ou informe a URL da imagem diretamente"
            type="url"
            value={imagemUrl}
            onChange={(e) => setImagemUrl(e.target.value)}
            placeholder="https://..."
          />

          <TextArea
            label="Descrição (opcional)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />

          {editando && (
            <label className="flex items-center gap-2 min-h-[44px] text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={ativo}
                onChange={(e) => setAtivo(e.target.checked)}
                className="w-5 h-5"
              />
              <span>Produto ativo no catálogo</span>
            </label>
          )}

          {erroForm && (
            <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
              {erroForm}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={ocupado}>
              Salvar
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
