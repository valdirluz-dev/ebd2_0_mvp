package br.com.ebd2.visita.dto;

import java.time.Instant;
import java.util.UUID;

public record SaldoResponse(UUID alunoId, int saldo, Instant atualizadoEm) {
}
