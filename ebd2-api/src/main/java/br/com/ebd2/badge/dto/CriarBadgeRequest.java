package br.com.ebd2.badge.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CriarBadgeRequest(
        @NotBlank @Size(max = 60) String nome,
        @Size(max = 255) String descricao,
        @NotBlank @Size(max = 255) String imagemUrl) {
}
