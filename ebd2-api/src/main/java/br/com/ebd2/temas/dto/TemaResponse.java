package br.com.ebd2.temas.dto;

import java.time.Instant;
import java.util.UUID;

public record TemaResponse(
        UUID id,
        String chave,
        String nome,
        String descricao,
        Integer precoDracmas,
        boolean publicado,
        String imagemPreviewUrl,
        String manifestoUrl,
        int versao,
        Instant createdAt,
        Instant updatedAt) {
}
