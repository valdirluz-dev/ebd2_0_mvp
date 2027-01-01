package br.com.ebd2.badge.service;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.badge.repository.BadgeRepository;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.dto.DesempenhoResponse;
import br.com.ebd2.ranking.service.RankingService;
import br.com.ebd2.sugestao.CasoSugestao;
import org.junit.jupiter.api.Test;

class BadgeAutomaticoServiceTest {

    @Test
    void concedeAcimaDaMediaAposMinimoDePresencas() {
        BadgeRepository badges = mock(BadgeRepository.class);
        RankingService ranking = mock(RankingService.class);
        ParametroService parametros = mock(ParametroService.class);
        UUID alunoId = UUID.randomUUID();
        when(parametros.obter("BADGE_ACIMA_MEDIA_AULAS_MIN")).thenReturn(3);
        when(ranking.desempenho(alunoId, "TRIMESTRE_ATUAL"))
                .thenReturn(desempenho(true, 3));

        new BadgeAutomaticoService(badges, ranking, parametros)
                .avaliarAcimaDaMedia(alunoId);

        verify(badges).concederPorCodigo(alunoId, "ALUNO_ACIMA_DA_MEDIA");
    }

    @Test
    void naoConcedeAcimaDaMediaAntesDoMinimo() {
        BadgeRepository badges = mock(BadgeRepository.class);
        RankingService ranking = mock(RankingService.class);
        ParametroService parametros = mock(ParametroService.class);
        UUID alunoId = UUID.randomUUID();
        when(parametros.obter("BADGE_ACIMA_MEDIA_AULAS_MIN")).thenReturn(3);
        when(ranking.desempenho(alunoId, "TRIMESTRE_ATUAL"))
                .thenReturn(desempenho(true, 2));

        new BadgeAutomaticoService(badges, ranking, parametros)
                .avaliarAcimaDaMedia(alunoId);

        verify(badges, never()).concederPorCodigo(alunoId, "ALUNO_ACIMA_DA_MEDIA");
    }

    private DesempenhoResponse desempenho(boolean acima, int presencas) {
        return new DesempenhoResponse(
                EscopoRanking.TRIMESTRE_ATUAL,
                null,
                0,
                null,
                new DesempenhoResponse.Frequencia(presencas, presencas, BigDecimal.valueOf(100)),
                new DesempenhoResponse.Elegibilidade(
                        80, BigDecimal.valueOf(100), List.of(), false, true, null),
                List.of(),
                List.of(),
                List.of(),
                acima,
                new DesempenhoResponse.Sugestao(CasoSugestao.ACIMA_MEDIA, null, "Acima"));
    }
}
