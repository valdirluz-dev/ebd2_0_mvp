package br.com.ebd2.usuario.dto;

import jakarta.validation.constraints.NotNull;

public record AtualizarAtivoRequest(@NotNull Boolean ativo) {
}
