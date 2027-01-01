package br.com.ebd2.ranking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;

public record DesempenhoResponse(
        EscopoRanking escopo,
        Periodo periodo,
        long pontos,
        Integer posicaoDesempenho,
        Frequencia frequencia,
        Elegibilidade elegibilidade,
        List<CriterioDesempenho> criterios,
        List<CriterioGrupo> pontosFortes,
        List<CriterioGrupo> pontosAMelhorar,
        boolean acimaDaMediaEmTodos,
        Sugestao sugestao) {

    public record Periodo(UUID id, String rotulo) {
    }

    public record Frequencia(int presencas, int aulasTotal, BigDecimal percentual) {
    }

    public record Elegibilidade(
            int minimoPercentual,
            BigDecimal frequenciaPercentual,
            List<UltimaAula> ultimasAulas,
            boolean faltouSemJustificativaNasUltimas3,
            boolean elegivel,
            String motivoInelegivel) {
    }

    public record UltimaAula(UUID aulaId, LocalDate data, String situacao) {
    }

    public record CriterioDesempenho(
            CriterioGrupo grupo,
            int pontosAluno,
            BigDecimal mediaTurma,
            Situacao situacao,
            BigDecimal distanciaPct) {
    }

    public enum Situacao {
        ACIMA,
        ABAIXO,
        IGUAL,
        IGNORADO
    }

    public record Sugestao(CasoSugestao caso, CriterioGrupo criterioGrupo, String texto) {
    }
}
