package br.com.ebd2.ranking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import br.com.ebd2.ranking.repository.RankingRepository;
import br.com.ebd2.ranking.repository.RankingRepository.AulaFrequencia;
import br.com.ebd2.ranking.repository.RankingRepository.LinhaRanking;
import br.com.ebd2.ranking.repository.RankingRepository.Periodo;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RankingServiceTest {

    @Mock
    private RankingRepository repository;

    @InjectMocks
    private RankingService service;

    private final UUID alunoId = UUID.randomUUID();
    private final UUID trimestreId = UUID.randomUUID();

    @Test
    void rankingDracmasNaoExibeValorNemPosicaoParaAlunoInativo() {
        prepararPeriodo();
        when(repository.listarRanking(
                TipoRanking.DRACMAS, EscopoRanking.GERAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, 0, 0, true, null)));

        var resposta = service.rankingDracmas(null);

        assertNull(resposta.itens().getFirst().valor());
        assertNull(resposta.itens().getFirst().posicao());
        assertFalse(resposta.itens().getFirst().destaque());
    }

    @Test
    void frequenciaAusenteERegistroAusenteNasUltimasAulasNaoGeramElegibilidadeNemFalta() {
        prepararPeriodo();
        when(repository.alunoExiste(alunoId)).thenReturn(true);
        when(repository.listarRanking(
                TipoRanking.DESEMPENHO, EscopoRanking.TRIMESTRE_ATUAL, trimestreId, hoje()))
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, 12, 4, false, 1)));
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
                .thenReturn(List.of(new LinhaRanking(alunoId, "aluno", null, 12, 4, false, 1)));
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

    private void prepararPeriodo() {
        when(repository.buscarTrimestreAtual(hoje())).thenReturn(Optional.of(
                new Periodo(trimestreId, "4º Trimestre 2026",
                        LocalDate.of(2026, 10, 4), LocalDate.of(2027, 1, 2))));
    }

    private static LocalDate hoje() {
        return LocalDate.now(java.time.ZoneId.of("America/Recife"));
    }
}
