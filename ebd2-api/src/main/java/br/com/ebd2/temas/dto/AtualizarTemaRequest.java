package br.com.ebd2.temas.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;

public record AtualizarTemaRequest(
        @NotBlank @Size(max = 100) String nome,
        @Size(max = 500) String descricao,
        @PositiveOrZero Integer precoDracmas,
        @NotBlank @Size(max = 500) String imagemPreviewUrl,
        @NotNull Boolean publicado,
        @NotNull JsonNode manifesto) {
}
