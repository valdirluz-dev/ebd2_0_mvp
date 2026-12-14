package br.com.ebd2.calendario.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CriarAulaRequest(
        @NotBlank String tipo,
        @NotNull LocalDate data) {
}
