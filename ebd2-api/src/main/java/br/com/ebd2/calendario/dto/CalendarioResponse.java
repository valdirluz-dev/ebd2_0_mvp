package br.com.ebd2.calendario.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record CalendarioResponse(
        String mes,
        List<AulaCalendarioResponse> aulas,
        List<EventoResponse> eventos) {
    public record AulaCalendarioResponse(
            UUID id, String tipo, LocalDate data, String status, boolean ultimaDoTrimestre) {
    }
}
