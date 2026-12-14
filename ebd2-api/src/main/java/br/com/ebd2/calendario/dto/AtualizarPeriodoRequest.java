package br.com.ebd2.calendario.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

public record AtualizarPeriodoRequest(
        @NotNull LocalDate dataInicio,
        @NotNull LocalDate dataFim) {
}
