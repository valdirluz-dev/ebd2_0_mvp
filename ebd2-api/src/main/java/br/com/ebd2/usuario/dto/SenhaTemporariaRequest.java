package br.com.ebd2.usuario.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SenhaTemporariaRequest(
        @NotBlank @Size(min = 8, max = 72,
                message = "A senha temporária deve ter de 8 a 72 caracteres")
        String senhaTemporaria) {
}
