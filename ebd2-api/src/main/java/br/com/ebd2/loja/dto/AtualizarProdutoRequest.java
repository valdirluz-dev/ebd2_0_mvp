package br.com.ebd2.loja.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Null;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record AtualizarProdutoRequest(
        @NotBlank @Size(max = 100) String nome,
        @Size(max = 500) String descricao,
        @PositiveOrZero Integer precoDracmas,
        @Size(max = 500) @Pattern(regexp = "^https://.+") String imagemUrl,
        @Null @Schema(hidden = true) String tipo,
        @NotNull Boolean ativo) {
}
