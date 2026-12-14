package br.com.ebd2.visita.dto;

import jakarta.validation.constraints.NotNull;

public record AtualizarVisitanteRequest(@NotNull Boolean convertido) {
}
