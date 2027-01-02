import React, { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Palette, ShoppingBag, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiAcessoLoja, apiListarProdutos, apiSaldoAluno } from '../api/endpoints';
import type { AcessoLoja, Produto } from '../api/tipos';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { CartConfirmModal, CartSummaryBody } from '../components/ui/CartDrawerModal';
import { Chips } from '../components/ui/Chips';
import { PageHeader } from '../components/ui/PageHeader';
import { ProductCard } from '../components/ui/ProductCard';
import { BannerAviso, EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { executarParaAlunoComFallback } from '../utils/apiHelpers';
import { formatarNumeroInteiro } from '../utils/formatters';

const ACESSO_PADRAO: AcessoLoja = {
  podeComprar: true,
  motivo: null,
  semanaInicio: '',
  semanaFim: '',
};

export function LojaPage() {
  const { usuario, saldoVersao } = useAuth();
  const {
    adicionar,
    alterarQuantidade,
    obterQuantidade,
    quantidadeTotal,
    aberto: carrinhoAberto,
    abrirCarrinho,
    fecharCarrinho,
  } = useCart();
  const { mostrarToast } = useToast();

  const ehAluno = usuario?.perfil === 'ALUNO';
  const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'FISICO' | 'DIGITAL'>('TODOS');
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [saldo, setSaldo] = useState<number>(0);
  const [acessoLoja, setAcessoLoja] = useState<AcessoLoja | null>(ACESSO_PADRAO);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await apiListarProdutos(
        filtroTipo === 'TODOS' ? undefined : { tipo: filtroTipo },
        Boolean(usuario)
      );
      setProdutos(lista);

      if (ehAluno && usuario) {
        const [saldoRes, acessoRes] = await Promise.allSettled([
          executarParaAlunoComFallback(usuario.id, (id) => apiSaldoAluno(id)),
          apiAcessoLoja(usuario.id),
        ]);
        if (saldoRes.status === 'fulfilled') {
          setSaldo(saldoRes.value.saldo ?? 0);
        }
        if (acessoRes.status === 'fulfilled') {
          setAcessoLoja(acessoRes.value);
        } else {
          setAcessoLoja(ACESSO_PADRAO);
        }
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [filtroTipo, usuario, ehAluno, saldoVersao]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function aoConcluirCompra(saldoApos?: number) {
    if (typeof saldoApos === 'number' && Number.isFinite(saldoApos)) {
      setSaldo(saldoApos);
    }
    await carregar();
  }

  const produtosExibicao = produtos.map((p) => ({
    ...p,
    jaAdquirido: Boolean(p.jaAdquirido),
    emBreve: p.situacaoPreco === 'EM_BREVE',
    gratuito: p.situacaoPreco === 'GRATUITO',
  }));

  const lojaLiberada = acessoLoja?.podeComprar ?? true;
  const motivoBloqueioTexto =
    acessoLoja?.motivo === 'FALTA_EBD'
      ? TEXTOS_UX.lojaBloqueadaFalta
      : TEXTOS_UX.lojaBloqueadaSemana;

  function avisarBloqueio() {
    mostrarToast(`${motivoBloqueioTexto} ${TEXTOS_UX.lojaGratuitosLiberados}`, 'aviso');
  }

  function handleAdicionar(produto: Produto) {
    const res = adicionar(produto, acessoLoja);
    if (!res.ok) {
      if (res.codigoErro === 'LOJA_BLOQUEADA') {
        avisarBloqueio();
      } else if (res.codigoErro) {
        mostrarToast(formatarMensagemErro(res.codigoErro), 'aviso');
      }
      return;
    }
    mostrarToast(`${produto.nome} adicionado ao carrinho.`, 'sucesso');
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho da Loja conforme Wireframe 6.3 */}
      {ehAluno && usuario ? (
        <section className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <Link
              to="/perfil"
              aria-label="Ir para meu perfil"
              className="shrink-0 rounded-full hover:opacity-90"
            >
              <Avatar fotoUrl={usuario.fotoUrl} nomeOuUsuario={usuario.nomeUsuario} size="lg" />
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Seu saldo
              </p>
              <p className="font-display text-[var(--color-primary)]">
                $ {formatarNumeroInteiro(saldo)}
              </p>
              <Link
                to="/meus-pedidos"
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-secondary)] hover:underline mt-0.5"
              >
                <span>Meus pedidos</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={abrirCarrinho}
            aria-label={`Abrir carrinho (${quantidadeTotal} itens)`}
            className="lg:hidden"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">Carrinho ({quantidadeTotal})</span>
          </Button>
        </section>
      ) : (
        <PageHeader
          titulo="Loja da EBD"
          subtitulo={
            usuario
              ? 'Catálogo de itens físicos e fundos digitais.'
              : 'Entre com sua conta de aluno para trocar suas dracmas.'
          }
        />
      )}

      {/* Aviso de loja bloqueada */}
      {ehAluno && !lojaLiberada && (
        <BannerAviso
          tipo="aviso"
          titulo={motivoBloqueioTexto}
          descricao={TEXTOS_UX.lojaGratuitosLiberados}
          acao={
            acessoLoja?.motivo === 'FALTA_EBD' ? (
              <Link
                to="/faltas"
                className="min-h-[44px] px-3.5 rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-warning)] text-xs font-bold text-[var(--color-text)] inline-flex items-center"
              >
                Enviar justificativa
              </Link>
            ) : undefined
          }
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Chips
          ariaLabel="Filtrar produtos por tipo"
          value={filtroTipo}
          onChange={setFiltroTipo}
          options={[
            { value: 'TODOS', label: 'Todos' },
            { value: 'FISICO', label: 'Físicos' },
            { value: 'DIGITAL', label: 'Digitais' },
          ]}
        />
        <Link
          to="/temas"
          className="ebd-btn ebd-btn-outline min-h-[44px] px-4 rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:bg-[var(--color-surface-muted)] inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap"
        >
          <Palette className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>UI Kits de tema</span>
        </Link>
      </div>

      {carregando ? (
        <SkeletonLista quantidade={4} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : produtos.length === 0 ? (
        <EmptyState icone={ShoppingBag} titulo={TEXTOS_UX.vazioLoja} />
      ) : (
        <div
          className={
            ehAluno
              ? 'grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start'
              : 'block'
          }
        >
          <div
            className={
              ehAluno
                ? 'grid grid-cols-2 sm:grid-cols-3 gap-4'
                : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'
            }
          >
            {produtosExibicao.map((produto) => (
              <ProductCard
                key={produto.id}
                produto={produto}
                ehAluno={ehAluno}
                lojaLiberada={lojaLiberada}
                quantidadeNoCarrinho={obterQuantidade(produto.id)}
                onAdicionar={handleAdicionar}
                onAlterarQuantidade={alterarQuantidade}
                onMotivoBloqueio={avisarBloqueio}
              />
            ))}
          </div>

          {/* Painel lateral do carrinho no PC (08_1 §6.3) */}
          {ehAluno && (
            <aside className="ebd-card hidden lg:block sticky top-24 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-[var(--color-border)]">
                <h2 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                  Seu carrinho
                </h2>
                <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                  {quantidadeTotal} {quantidadeTotal === 1 ? 'item' : 'itens'}
                </span>
              </div>
              <CartSummaryBody
                saldoAtual={saldo}
                acessoLoja={acessoLoja}
                onPedidoConcluido={aoConcluirCompra}
              />
            </aside>
          )}
        </div>
      )}

      {ehAluno && (
        <CartConfirmModal
          open={carrinhoAberto}
          onOpenChange={(o) => (o ? abrirCarrinho() : fecharCarrinho())}
          saldoAtual={saldo}
          acessoLoja={acessoLoja}
          onPedidoConcluido={aoConcluirCompra}
        />
      )}
    </div>
  );
}
