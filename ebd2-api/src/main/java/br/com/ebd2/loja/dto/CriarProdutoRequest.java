package br.com.ebd2.loja.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CriarProdutoRequest(
        @NotBlank @Size(max = 100) String nome,
        @Size(max = 500) String descricao,
        @NotBlank @Pattern(regexp = "FISICO|DIGITAL") String tipo,
        @PositiveOrZero Integer precoDracmas,
        @Size(max = 500) @Pattern(regexp = "^https://.+") String imagemUrl) {
}
