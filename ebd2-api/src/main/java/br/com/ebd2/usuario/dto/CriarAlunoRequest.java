package br.com.ebd2.usuario.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CriarAlunoRequest(
        @NotBlank
        @Pattern(regexp = "^[A-Za-z0-9._-]{3,30}$",
                message = "Use de 3 a 30 letras, números, ponto, hífen ou sublinhado")
        String nomeUsuario,
        @NotBlank @Size(max = 100) String nome,
        @NotNull @Past LocalDate dataNascimento,
        @NotBlank @Size(min = 8, max = 72,
                message = "A senha temporária deve ter de 8 a 72 caracteres")
        String senhaTemporaria) {
}
