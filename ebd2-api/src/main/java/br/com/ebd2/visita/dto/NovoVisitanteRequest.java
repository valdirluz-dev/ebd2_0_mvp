package br.com.ebd2.visita.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record NovoVisitanteRequest(
        @NotBlank @Size(max = 100) String nome,
        @NotNull Boolean convertido) {
}
