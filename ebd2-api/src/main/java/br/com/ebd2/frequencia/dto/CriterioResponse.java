package br.com.ebd2.frequencia.dto;

import java.util.UUID;

public record CriterioResponse(UUID id, String codigo, String nome, String grupo, int dracmas, boolean ativo) {
}
