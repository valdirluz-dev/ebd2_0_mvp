package br.com.ebd2.calendario.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record SemestreResponse(
        int ano, int semestre, LocalDate dataInicio, LocalDate dataFim, List<UUID> trimestreIds) {
}
