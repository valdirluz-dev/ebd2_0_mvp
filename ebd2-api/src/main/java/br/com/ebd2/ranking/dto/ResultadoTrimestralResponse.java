package br.com.ebd2.ranking.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record ResultadoTrimestralResponse(
        UUID alunoId,
        String nomeUsuario,
        Integer posicao,
        long pontos,
        int presencas,
        BigDecimal percentualFrequencia,
        boolean elegivel,
        String motivoInelegivel,
        boolean premiado) {
}
