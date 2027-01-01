package br.com.ebd2.temas.dto;

import java.time.Instant;

public record TemaAtivoResponse(TemaResponse tema, Instant ativadoEm) {
}
