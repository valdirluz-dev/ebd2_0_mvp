package br.com.ebd2.notificacao.dto;

import java.time.Instant;
import java.util.UUID;

public record NotificacaoResponse(
        UUID id,
        String tipo,
        String titulo,
        String mensagem,
        String referenciaTipo,
        UUID referenciaId,
        boolean lida,
        Instant lidaEm,
        Instant createdAt) {
}
