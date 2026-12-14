package br.com.ebd2.versiculo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VersiculoRequest(
        @NotBlank @Size(max = 60) String referencia,
        @NotBlank @Size(max = 600) String texto) {
}
