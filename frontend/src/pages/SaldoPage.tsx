import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Coins } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiExtratoAluno, apiSaldoAluno } from '../api/endpoints';
import type { ItemExtrato, Pagina, SaldoResposta } from '../api/tipos';
import { Button } from '../components/ui/Button';
import { Chips } from '../components/ui/Chips';
import { ExtratoItemRow } from '../components/ui/ExtratoItem';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro, TEXTOS_UX } from '../mensagens';
import { executarParaAlunoComFallback } from '../utils/apiHelpers';
import { formatarNumeroInteiro } from '../utils/formatters';

export function SaldoPage() {
  const { usuario, saldoVersao } = useAuth();
  const navigate = useNavigate();

  const [origem, setOrigem] = useState<string>('TODAS');
  const [saldo, setSaldo] = useState<SaldoResposta | null>(null);
  const [pagina, setPagina] = useState<Pagina<ItemExtrato> | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!usuario) return;
    setCarregando(true);
    setErro(null);
    try {
      const [salRes, extRes] = await Promise.all([
        executarParaAlunoComFallback(usuario.id, (id) => apiSaldoAluno(id)),
        executarParaAlunoComFallback(usuario.id, (id) =>
          apiExtratoAluno(id, {
            origem: origem === 'TODAS' ? undefined : origem,
            page: pageIdx,
            size: 20,
          })
        ),
      ]);
      setSaldo(salRes);
      setPagina(extRes);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErro(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErro(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setCarregando(false);
    }
  }, [usuario, origem, pageIdx, saldoVersao]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function handleMudarOrigem(nova: string) {
    setOrigem(nova);
    setPageIdx(0);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        titulo="Saldo e extrato"
        subtitulo="Veja cada crédito e débito com origem e data."
        voltarPara="/desempenho"
      />

      <section className="ebd-panel-accent rounded-[var(--radius-lg)] bg-[var(--color-panel)] text-[#F5F5F0] p-5 sm:p-6 flex items-center justify-between gap-4 shadow-[var(--shadow-sm)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C9D6E3]">
            Saldo disponível
          </p>
          <p className="font-display text-[#F5F5F0] mt-1">
            {formatarNumeroInteiro(saldo?.saldo ?? 0)} dracmas
          </p>
        </div>
        <Coins className="w-10 h-10 text-[#C9D6E3] shrink-0" aria-hidden="true" />
      </section>

      <Chips
        ariaLabel="Filtrar extrato por origem"
        value={origem}
        onChange={handleMudarOrigem}
        options={[
          { value: 'TODAS', label: 'Todas' },
          { value: 'EXTRA', label: 'Extras' },
          { value: 'DESAFIO', label: 'Desafios' },
          { value: 'PRESENCA', label: 'Aulas' },
          { value: 'VISITANTE', label: 'Visitantes' },
          { value: 'PEDIDO', label: 'Loja' },
        ]}
      />

      {carregando ? (
        <SkeletonLista quantidade={5} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : !pagina || pagina.content.length === 0 ? (
        <EmptyState
          icone={Coins}
          titulo={TEXTOS_UX.vazioExtrato}
          acao={
            <Button onClick={() => navigate('/calendario')}>
              <Calendar className="w-4 h-4" />
              Ver calendário
            </Button>
          }
        />
      ) : (
        <div className="ebd-card rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 sm:px-5 shadow-[var(--shadow-sm)]">
          {pagina.content.map((item) => (
            <ExtratoItemRow key={item.id} item={item} />
          ))}

          {pagina.totalPages > 1 && (
            <div className="py-4 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pageIdx <= 0}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              >
                Anterior
              </Button>
              <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                Página {pagina.page + 1} de {pagina.totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={Boolean(pagina.last)}
                onClick={() => setPageIdx((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
