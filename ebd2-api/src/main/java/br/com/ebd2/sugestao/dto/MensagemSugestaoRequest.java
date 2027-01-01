package br.com.ebd2.sugestao.dto;

import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MensagemSugestaoRequest(
        @NotBlank @Size(max = 300) String texto,
        @NotNull CasoSugestao caso,
        CriterioGrupo criterioGrupo,
        @NotNull Boolean ativa) {
}
