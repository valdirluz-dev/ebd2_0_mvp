package br.com.ebd2.calendario.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record PeriodoResponse(
        UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim,
        Instant encerradoEm, boolean atual) {
}
