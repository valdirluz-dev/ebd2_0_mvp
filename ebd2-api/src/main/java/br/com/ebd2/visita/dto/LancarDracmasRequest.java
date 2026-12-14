package br.com.ebd2.visita.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record LancarDracmasRequest(
        @NotBlank String tipo,
        @NotNull @Min(1) Integer valor,
        @NotBlank @Size(max = 200) String motivo) {
}
