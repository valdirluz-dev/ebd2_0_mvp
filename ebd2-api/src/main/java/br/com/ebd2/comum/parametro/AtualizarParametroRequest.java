package br.com.ebd2.comum.parametro;

import jakarta.validation.constraints.NotNull;

public record AtualizarParametroRequest(@NotNull Integer valor) {
}
