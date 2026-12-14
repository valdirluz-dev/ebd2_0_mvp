package br.com.ebd2.calendario.dto;

import java.time.LocalDate;
import java.util.UUID;

public record EventoResponse(
        UUID id, String titulo, LocalDate data, String descricao, String cor, String categoria) {
}
