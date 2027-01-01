package br.com.ebd2.temas.dto;

import java.time.Instant;

public record TemaInventarioResponse(
        TemaResponse tema,
        Instant adquiridoEm,
        boolean ativo) {
}
