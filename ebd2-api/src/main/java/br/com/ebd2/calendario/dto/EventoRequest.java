package br.com.ebd2.calendario.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EventoRequest(
        @NotBlank @Size(max = 100) String titulo,
        @NotNull LocalDate data,
        @Size(max = 500) String descricao,
        @Size(max = 7) String cor,
        @Size(max = 40) String categoria) {
}
