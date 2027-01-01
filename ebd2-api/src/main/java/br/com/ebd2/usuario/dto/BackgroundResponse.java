package br.com.ebd2.usuario.dto;

import java.util.UUID;

public record BackgroundResponse(UUID produtoId, String nome, String imagemUrl) {
}
