package br.com.ebd2.calendario.dto;

import java.time.LocalDate;
import java.util.UUID;

public record AulaResponse(
        UUID id,
        String tipo,
        LocalDate data,
        LocalDate dataOriginal,
        String status,
        boolean ultimaDoTrimestre,
        Boolean temRegistros) {
}
