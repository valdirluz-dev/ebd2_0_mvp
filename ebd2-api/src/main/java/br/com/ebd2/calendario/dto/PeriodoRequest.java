package br.com.ebd2.calendario.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PeriodoRequest(
        @NotBlank @Size(max = 30) String rotulo,
        @NotNull LocalDate dataInicio,
        @NotNull LocalDate dataFim) {
}
