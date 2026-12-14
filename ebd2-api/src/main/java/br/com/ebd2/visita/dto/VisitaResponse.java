package br.com.ebd2.visita.dto;

import java.util.UUID;

public record VisitaResponse(
        UUID visitaId,
        boolean creditouDracmas,
        int dracmas,
        int visitasNoTrimestre,
        UUID decisaoPendenteId) {
}
