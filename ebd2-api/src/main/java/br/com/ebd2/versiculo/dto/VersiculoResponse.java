package br.com.ebd2.versiculo.dto;

import java.time.Instant;
import java.util.UUID;

public record VersiculoResponse(UUID id, String referencia, String texto, Instant createdAt) {
}
