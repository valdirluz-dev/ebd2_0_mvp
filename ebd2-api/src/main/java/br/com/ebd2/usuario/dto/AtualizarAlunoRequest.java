package br.com.ebd2.usuario.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

public record AtualizarAlunoRequest(
        @NotBlank @Size(max = 100) String nome,
        @NotNull @Past LocalDate dataNascimento,
        @Size(max = 300) String bio) {
}
