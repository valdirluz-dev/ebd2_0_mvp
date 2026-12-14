package br.com.ebd2.visita.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ExtratoDracmaResponse(
        UUID id,
        String origem,
        int valor,
        LocalDate dataCompetencia,
        String descricao,
        String motivo,
        UUID aulaId,
        Instant createdAt) {
}
