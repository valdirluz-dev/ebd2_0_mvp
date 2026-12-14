package br.com.ebd2.acesso.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Informe o nome de usuário")
        @Size(max = 100, message = "O nome de usuário é inválido")
        String nomeUsuario,
        @NotBlank(message = "Informe a senha")
        @Size(max = 72, message = "A senha é inválida")
        String senha) {
}
