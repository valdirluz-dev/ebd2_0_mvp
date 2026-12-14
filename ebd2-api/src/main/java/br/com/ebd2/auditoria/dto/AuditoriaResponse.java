package br.com.ebd2.auditoria.dto;

import java.time.Instant;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;

public record AuditoriaResponse(
        long id,
        Ator ator,
        String acao,
        String entidade,
        UUID entidadeId,
        JsonNode dadosAntes,
        JsonNode dadosDepois,
        Instant createdAt) {

    public record Ator(String nomeUsuario) {
    }
}
