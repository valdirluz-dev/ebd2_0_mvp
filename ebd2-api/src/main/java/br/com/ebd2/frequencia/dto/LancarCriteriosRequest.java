package br.com.ebd2.frequencia.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LancarCriteriosRequest(
        @NotEmpty @Size(max = 200) List<@NotNull @Valid Lancamento> lancamentos) {

    public record Lancamento(
            @NotNull UUID alunoId,
            @NotNull @NotEmpty @Pattern(regexp = "[A-Z0-9_]+") String criterio) {
    }
}
