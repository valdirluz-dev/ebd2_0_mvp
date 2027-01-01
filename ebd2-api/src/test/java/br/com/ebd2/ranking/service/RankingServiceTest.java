package br.com.ebd2.ranking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.badge.service.BadgeService;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import br.com.ebd2.ranking.repository.RankingRepository;
import br.com.ebd2.ranking.repository.RankingRepository.AulaFrequencia;
import br.com.ebd2.ranking.repository.RankingRepository.LinhaRanking;
import br.com.ebd2.ranking.repository.RankingRepository.Periodo;
import br.com.ebd2.ranking.repository.RankingRepository.PontosGrupo;
import br.com.ebd2.sugestao.CriterioGrupo;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RankingServiceTest {

    @Mock
    private RankingRepository repository;

    @Mock
    private BadgeService badges;

    @InjectMocks
    private RankingService service;

    private final UUID alunoId = UUID.randomUUID();
    private final UUID trimestreId = UUID.randomUUID();

    @Test
    void rankingDracmasNaoExibeValorNemPosicaoParaAlunoInativo() {
        prepararPeriodo();
        when(repository.listarRanking(
                TipoRanking.DRACMAS, EscopoRanking.GERAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 0, 0, true, null)));

        var resposta = service.rankingDracmas(null);

        assertNull(resposta.itens().getFirst().valor());
        assertNull(resposta.itens().getFirst().posicao());
        assertFalse(resposta.itens().getFirst().destaque());
    }

    @Test
    void posicoesPerfilMantemDracmasGeraisSemTrimestreEDeixaDesempenhoNulo() {
        when(repository.buscarTrimestreAtual(hoje())).thenReturn(Optional.empty());
        when(repository.listarRanking(TipoRanking.DRACMAS, EscopoRanking.GERAL, null, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 10, 0, false, 1)));

        var posicoes = service.posicoesPerfil(alunoId);

        assertEquals(1, posicoes.dracmas());
        assertNull(posicoes.desempenho());
        verify(repository, never()).listarRanking(
                TipoRanking.DESEMPENHO, EscopoRanking.TRIMESTRE_ATUAL, null, hoje());
    }

    @Test
    void posicoesPerfilDeixaNulasParaAlunoInativoNoRanking() {
        prepararPeriodo();
        when(repository.listarRanking(TipoRanking.DRACMAS, EscopoRanking.GERAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 10, 0, true, null)));
        when(repository.listarRanking(
                TipoRanking.DESEMPENHO, EscopoRanking.TRIMESTRE_ATUAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 10, 0, true, null)));

        var posicoes = service.posicoesPerfil(alunoId);

        assertNull(posicoes.dracmas());
        assertNull(posicoes.desempenho());
    }

    @Test
    void frequenciaAusenteERegistroAusenteNasUltimasAulasNaoGeramElegibilidadeNemFalta() {
        prepararPeriodo();
        when(repository.alunoExiste(alunoId)).thenReturn(true);
        when(repository.listarRanking(
                TipoRanking.DESEMPENHO, EscopoRanking.TRIMESTRE_ATUAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 12, 4, false, 1)));
        when(repository.buscarFrequenciaTrimestre(alunoId, trimestreId)).thenReturn(Optional.empty());
        when(repository.listarUltimasAulas(alunoId, trimestreId, hoje()))
                .thenReturn(List.of(new AulaFrequencia(UUID.randomUUID(), hoje(), null)));

        var resposta = service.desempenho(alunoId, null);

        assertFalse(resposta.elegibilidade().elegivel());
        assertFalse(resposta.elegibilidade().faltouSemJustificativaNasUltimas3());
        assertEquals("SEM_FREQUENCIA", resposta.elegibilidade().motivoInelegivel());
        assertNull(resposta.frequencia().percentual());
    }

    @Test
    void faltaJustificadaNaoTornaAlunoInelegivel() {
        prepararPeriodo();
        when(repository.alunoExiste(alunoId)).thenReturn(true);
        when(repository.listarRanking(
                TipoRanking.DESEMPENHO, EscopoRanking.TRIMESTRE_ATUAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 12, 4, false, 1)));
        when(repository.buscarFrequenciaTrimestre(alunoId, trimestreId))
                .thenReturn(Optional.of(new RankingRepository.FrequenciaTrimestre(
                        4, 5, new BigDecimal("80.00"))));
        when(repository.listarUltimasAulas(alunoId, trimestreId, hoje()))
                .thenReturn(List.of(new AulaFrequencia(UUID.randomUUID(), hoje(), "FJ")));

        var resposta = service.desempenho(alunoId, null);

        assertTrue(resposta.elegibilidade().elegivel());
        assertFalse(resposta.elegibilidade().faltouSemJustificativaNasUltimas3());
        assertNull(resposta.elegibilidade().motivoInelegivel());
    }

    @Test
    void desempenhoCompletoIncluiOsSeteGruposNoEscopoGeralSemPeriodo() {
        prepararPeriodo();
        when(repository.alunoExiste(alunoId)).thenReturn(true);
        when(repository.listarRanking(
                TipoRanking.DESEMPENHO, EscopoRanking.GERAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, null, 12, 4, false, 1)));
        when(repository.buscarFrequenciaTrimestre(alunoId, trimestreId))
                .thenReturn(Optional.of(new RankingRepository.FrequenciaTrimestre(
                        4, 5, new BigDecimal("80.00"))));
        when(repository.listarUltimasAulas(alunoId, trimestreId, hoje()))
                .thenReturn(List.of(new AulaFrequencia(UUID.randomUUID(), hoje(), "P")));
        when(repository.listarPontosPorGrupo(alunoId, null)).thenReturn(List.of(
                new PontosGrupo("PRESENCA", 12, new BigDecimal("10.00")),
                new PontosGrupo("BIBLIA", 6, new BigDecimal("8.00")),
                new PontosGrupo("PERGUNTAS", 5, new BigDecimal("5.00")),
                new PontosGrupo("INTERACAO", 4, new BigDecimal("6.00")),
                new PontosGrupo("PONTUALIDADE", 3, new BigDecimal("3.00")),
                new PontosGrupo("AULA_MINISTRADA", 7, new BigDecimal("9.00")),
                new PontosGrupo("VISITANTES", 2, new BigDecimal("0.00"))));
        when(repository.existeLancamentoNaEscala(null)).thenReturn(true);

        var resposta = service.desempenho(alunoId, "GERAL");

        assertNull(resposta.periodo());
        assertEquals(7, resposta.criterios().size());
        assertEquals(CriterioGrupo.PRESENCA, resposta.criterios().get(0).grupo());
        assertEquals("ACIMA", resposta.criterios().get(0).situacao().name());
        assertEquals("ABAIXO", resposta.criterios().get(1).situacao().name());
        assertEquals(new BigDecimal("25.00"),
                resposta.criterios().get(1).distanciaPct());
        assertEquals(List.of(CriterioGrupo.PRESENCA),
                resposta.pontosFortes());
        assertFalse(resposta.acimaDaMediaEmTodos());
    }

    @Test
    void resultadoPremiaOsTresPrimeirosElegiveisDoRanking() {
        when(repository.buscarPeriodoResultado(trimestreId))
                .thenReturn(Optional.of(new RankingRepository.PeriodoResultado(trimestreId, "Trimestre", null)));
        when(repository.listarAlunosComFaltaNasUltimasTres(trimestreId, hoje())).thenReturn(Set.of());
        when(repository.listarResultadoAtual(trimestreId)).thenReturn(List.of(
                resultado(alunoId, 1, 100, new BigDecimal("79.99")),
                resultado(UUID.randomUUID(), 2, 90, null),
                resultado(UUID.randomUUID(), 3, 80, new BigDecimal("80.00")),
                resultado(UUID.randomUUID(), 4, 70, new BigDecimal("95.00")),
                resultado(UUID.randomUUID(), 5, 60, new BigDecimal("100.00")),
                resultado(UUID.randomUUID(), 6, 50, new BigDecimal("90.00"))));

        var resposta = service.resultado(trimestreId);

        assertEquals(List.of(false, false, true, true, true, false),
                resposta.stream().map(item -> item.premiado()).toList());
        assertEquals("FREQUENCIA_BAIXA", resposta.getFirst().motivoInelegivel());
        assertEquals("SEM_FREQUENCIA", resposta.get(1).motivoInelegivel());
    }

    @Test
    void reabrirPeriodoAbertoRetornaConflitoSemAlterarArquivo() {
        when(repository.bloquearPeriodoResultado(trimestreId))
                .thenReturn(Optional.of(new RankingRepository.PeriodoResultado(trimestreId, "Trimestre", null)));

        ErroApiException erro = assertThrows(
                ErroApiException.class, () -> service.reabrirPeriodo(trimestreId));

        assertEquals("PERIODO_NAO_ENCERRADO", erro.codigo());
        verify(repository, never()).reabrirPeriodo(trimestreId);
    }

    @Test
    void encerrarPeriodoArquivaResultadoCalculado() {
        when(repository.bloquearPeriodoResultado(trimestreId))
                .thenReturn(Optional.of(new RankingRepository.PeriodoResultado(trimestreId, "Trimestre", null)));
        when(repository.listarAlunosComFaltaNasUltimasTres(trimestreId, hoje())).thenReturn(Set.of());
        when(repository.listarResultadoAtual(trimestreId)).thenReturn(List.of(
                resultado(alunoId, 1, 10, new BigDecimal("100.00"))));
        when(repository.listarAlunosParaBadgesEncerramento(trimestreId)).thenReturn(List.of());

        service.encerrarPeriodo(trimestreId);

        verify(repository).arquivarResultado(
                org.mockito.ArgumentMatchers.eq(trimestreId),
                org.mockito.ArgumentMatchers.argThat(items -> items.size() == 1
                        && items.getFirst().premiado()));
    }

    @Test
    void encerrarPeriodoJaEncerradoEIdempotente() {
        when(repository.bloquearPeriodoResultado(trimestreId))
                .thenReturn(Optional.of(new RankingRepository.PeriodoResultado(
                        trimestreId, "Trimestre", java.time.Instant.now())));

        var resposta = service.encerrarPeriodo(trimestreId);

        assertTrue(resposta.badgesConcedidos().isEmpty());
        verify(repository, never()).arquivarResultado(
                org.mockito.ArgumentMatchers.eq(trimestreId),
                org.mockito.ArgumentMatchers.anyList());
        verify(repository, never()).listarResultadoAtual(trimestreId);
    }

    @Test
    void encerraEDevolveSomenteBadgesConcedidosPelaPrimeiraVez() {
        UUID alunoModelo = UUID.randomUUID();
        UUID alunoCemPorCento = UUID.randomUUID();
        when(repository.bloquearPeriodoResultado(trimestreId))
                .thenReturn(Optional.of(new RankingRepository.PeriodoResultado(trimestreId, "Trimestre", null)));
        when(repository.listarAlunosComFaltaNasUltimasTres(trimestreId, hoje())).thenReturn(Set.of());
        when(repository.listarResultadoAtual(trimestreId)).thenReturn(List.of());
        when(repository.listarAlunosParaBadgesEncerramento(trimestreId)).thenReturn(List.of(
                new RankingRepository.AlunoBadgeEncerramento(alunoModelo, "modelo", false, true),
                new RankingRepository.AlunoBadgeEncerramento(alunoCemPorCento, "cem", true, true)));
        when(badges.concederAutomaticoSeNovo(alunoModelo, "ALUNO_MODELO"))
                .thenReturn(Optional.of("Aluno modelo"));
        when(badges.concederAutomaticoSeNovo(alunoCemPorCento, "CEM_POR_CENTO_PRESENCA"))
                .thenReturn(Optional.of("100% presença"));
        when(badges.concederAutomaticoSeNovo(alunoCemPorCento, "ALUNO_MODELO"))
                .thenReturn(Optional.empty());

        var resposta = service.encerrarPeriodo(trimestreId);

        assertEquals(List.of(
                new br.com.ebd2.ranking.dto.EncerrarPeriodoResponse.BadgeConcedido(
                        alunoModelo, "modelo", List.of("Aluno modelo")),
                new br.com.ebd2.ranking.dto.EncerrarPeriodoResponse.BadgeConcedido(
                        alunoCemPorCento, "cem", List.of("100% presença"))),
                resposta.badgesConcedidos());
        verify(badges).concederAutomaticoSeNovo(alunoCemPorCento, "ALUNO_MODELO");
    }

    private RankingRepository.ResultadoBase resultado(
            UUID id, int posicao, long pontos, BigDecimal frequencia) {
        return new RankingRepository.ResultadoBase(id, "aluno", posicao, pontos, posicao, frequencia);
    }

    private void prepararPeriodo() {
        when(repository.buscarTrimestreAtual(hoje())).thenReturn(Optional.of(
                new Periodo(trimestreId, "4º Trimestre 2026",
                        LocalDate.of(2026, 10, 4), LocalDate.of(2027, 1, 2))));
    }

    private static LocalDate hoje() {
        return LocalDate.now(java.time.ZoneId.of("America/Recife"));
    }
}
