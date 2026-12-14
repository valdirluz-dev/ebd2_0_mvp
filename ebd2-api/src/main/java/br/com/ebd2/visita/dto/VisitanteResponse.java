package br.com.ebd2.visita.dto;

import java.util.UUID;

public record VisitanteResponse(
        UUID id,
        String nome,
        boolean convertido,
        int visitasNoTrimestre) {
}
