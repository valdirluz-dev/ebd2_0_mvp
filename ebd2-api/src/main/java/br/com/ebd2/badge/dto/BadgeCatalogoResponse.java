package br.com.ebd2.badge.dto;

import java.util.UUID;

public record BadgeCatalogoResponse(
        UUID id,
        String codigo,
        String nome,
        String descricao,
        String tipo,
        String imagemUrl) {
}
