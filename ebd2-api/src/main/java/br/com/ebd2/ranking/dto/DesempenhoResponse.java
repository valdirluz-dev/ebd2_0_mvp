package br.com.ebd2.ranking.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.ranking.EscopoRanking;

public record DesempenhoResponse(
        EscopoRanking escopo,
        Periodo periodo,
        long pontos,
        Integer posicaoDesempenho,
        Frequencia frequencia,
        Elegibilidade elegibilidade) {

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
}
