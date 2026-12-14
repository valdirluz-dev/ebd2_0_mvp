package br.com.ebd2.acesso.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RefreshRequest(
        @NotBlank(message = "Informe o refresh token")
        @Size(max = 128, message = "O refresh token é inválido")
        String refreshToken) {
}
