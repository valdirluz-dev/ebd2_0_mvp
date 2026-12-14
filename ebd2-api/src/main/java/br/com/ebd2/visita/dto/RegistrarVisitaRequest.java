package br.com.ebd2.visita.dto;

import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record RegistrarVisitaRequest(
        @NotNull UUID aulaId,
        @NotNull UUID alunoId,
        UUID visitanteId,
        @Valid NovoVisitanteRequest novoVisitante) {
}
