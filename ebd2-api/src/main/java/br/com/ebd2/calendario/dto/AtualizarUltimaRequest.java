package br.com.ebd2.calendario.dto;

import jakarta.validation.constraints.NotNull;

public record AtualizarUltimaRequest(@NotNull Boolean valor) {
}
