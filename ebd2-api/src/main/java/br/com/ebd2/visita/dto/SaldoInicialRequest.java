package br.com.ebd2.visita.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record SaldoInicialRequest(
        @NotNull @Min(1) Integer valor,
        Boolean confirmar) {
}
