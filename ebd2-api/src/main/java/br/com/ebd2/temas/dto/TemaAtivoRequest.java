package br.com.ebd2.temas.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record TemaAtivoRequest(@NotNull UUID temaId) {
}
