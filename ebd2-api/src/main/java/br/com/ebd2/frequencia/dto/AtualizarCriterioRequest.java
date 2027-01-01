package br.com.ebd2.frequencia.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AtualizarCriterioRequest(
        @NotNull @Positive Integer dracmas,
        Boolean ativo) {
}
