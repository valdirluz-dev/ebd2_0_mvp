import React, { useCallback, useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiRankingDesempenho, apiRankingDracmas } from '../api/endpoints';
import type { Ranking } from '../api/tipos';
import { Chips } from '../components/ui/Chips';
import { PageHeader } from '../components/ui/PageHeader';
import { RankingRow } from '../components/ui/RankingRow';
import { EmptyState, ErrorState, SkeletonLista } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatarMensagemErro } from '../mensagens';

export function RankingsPage() {
  const { usuario } = useAuth();
  const { tema, obterAssetTema, manifestoEfetivo } = useTheme();
  const navigate = useNavigate();
  const rankingBgUrl = obterAssetTema('rankingBackground');
  const usarArenaProcedural = !rankingBgUrl && manifestoEfetivo.skin === 'galaxy';

  const ehProfessor = usuario?.perfil === 'PROFESSOR';

  const [tipo, setTipo] = useState<'DRACMAS' | 'DESEMPENHO'>(
    ehProfessor ? 'DRACMAS' : 'DESEMPENHO'
  );
  const [escopo, setEscopo] = useState<'GERAL' | 'TRIMESTRE_ATUAL'>(
    ehProfessor ? 'GERAL' : 'TRIMESTRE_ATUAL'
  );
  const [dados, setDados] = useState<Ranking | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const escopoEfetivo: 'GERAL' | 'TRIMESTRE_ATUAL' = ehProfessor
    ? escopo
    : tipo === 'DESEMPENHO'
      ? 'TRIMESTRE_ATUAL'
      : 'GERAL';

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res =
        tipo === 'DRACMAS'
          ? await apiRankingDracmas(escopoEfetivo)
          : await apiRankingDesempenho(escopoEfetivo);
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
  }, [tipo, escopoEfetivo]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function handleMudarTipo(novoTipo: 'DRACMAS' | 'DESEMPENHO') {
    setTipo(novoTipo);
    if (novoTipo === 'DESEMPENHO') {
      setEscopo('TRIMESTRE_ATUAL');
    } else {
      setEscopo('GERAL');
    }
  }

  const titulo = tipo === 'DRACMAS' ? 'Ranking de dracmas' : 'Ranking de desempenho';
  const subtitulo =
    dados?.periodo?.rotulo && escopoEfetivo === 'TRIMESTRE_ATUAL'
      ? `Trimestre atual · ${dados.periodo.rotulo}`
      : escopoEfetivo === 'GERAL'
        ? 'Classificação geral acumulada'
        : 'Classificação do trimestre atual';

  return (
    <div className="space-y-5">
      <PageHeader titulo={titulo} subtitulo={subtitulo} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Chips
          ariaLabel="Tipo de ranking"
          value={tipo}
          onChange={handleMudarTipo}
          options={[
            { value: 'DRACMAS', label: 'Dracmas' },
            { value: 'DESEMPENHO', label: 'Desempenho' },
          ]}
        />
        {ehProfessor && (
          <Chips
            ariaLabel="Período do ranking"
            value={escopo}
            onChange={setEscopo}
            options={[
              { value: 'GERAL', label: 'Geral' },
              { value: 'TRIMESTRE_ATUAL', label: 'Trimestre atual' },
            ]}
          />
        )}
      </div>

      {carregando ? (
        <SkeletonLista quantidade={6} />
      ) : erro ? (
        <ErrorState mensagem={erro} aoTentarNovamente={carregar} />
      ) : !dados || !Array.isArray(dados.itens) || dados.itens.length === 0 ? (
        <EmptyState
          icone={Trophy}
          titulo="Ranking ainda sem participantes"
          descricao="Assim que houver lançamentos de presença e critérios, a classificação aparece aqui."
        />
      ) : rankingBgUrl || usarArenaProcedural ? (
        <section
          className={`relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] p-2.5 sm:p-5 ${
            usarArenaProcedural ? 'ebd-ranking-arena' : ''
          }`}
        >
          {rankingBgUrl && (
            <>
              <img
                src={rankingBgUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                  tema === 'dark' ? 'opacity-55' : 'opacity-[0.14]'
                }`}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    tema === 'dark'
                      ? 'linear-gradient(180deg, rgba(10,5,24,0.62) 0%, rgba(10,5,24,0.82) 100%)'
                      : 'linear-gradient(180deg, rgba(244,241,252,0.78) 0%, rgba(244,241,252,0.92) 100%)',
                }}
              />
            </>
          )}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-3">
            {dados.itens.map((item) => (
              <RankingRow
                key={item.alunoId}
                item={item}
                tipo={tipo}
                ehUsuarioAtual={Boolean(usuario && item.alunoId === usuario.id)}
                onSelecionar={usuario ? (id) => navigate(`/perfil/${id}`) : undefined}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {dados.itens.map((item) => (
            <RankingRow
              key={item.alunoId}
              item={item}
              tipo={tipo}
              ehUsuarioAtual={Boolean(usuario && item.alunoId === usuario.id)}
              onSelecionar={usuario ? (id) => navigate(`/perfil/${id}`) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
