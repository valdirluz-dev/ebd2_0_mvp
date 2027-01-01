package br.com.ebd2.ranking.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;

public record RankingResponse(
        TipoRanking tipo,
        EscopoRanking escopo,
        Periodo periodo,
        OffsetDateTime atualizadoEm,
        List<Item> itens) {

    public record Periodo(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
    }

    public record Item(
            Integer posicao,
            UUID alunoId,
            String nomeUsuario,
            String fotoUrl,
            String backgroundUrl,
            Long valor,
            boolean destaque,
            boolean inativo) {
    }
}
