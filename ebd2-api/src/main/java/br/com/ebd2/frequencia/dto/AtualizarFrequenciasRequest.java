package br.com.ebd2.frequencia.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AtualizarFrequenciasRequest(
        @NotEmpty @Size(max = 100) List<@NotNull @Valid Item> itens) {

    public record Item(
            @NotNull UUID alunoId,
            @NotNull @Pattern(regexp = "P|F|FJ") String situacao,
            Boolean semAjusteDeDracmas) {
    }
}
