package br.com.ebd2.usuario.dto;

import java.util.UUID;

public record PerfilPublicoResponse(
        UUID id,
        String nomeUsuario,
        String bio,
        String fotoUrl,
        String backgroundUrl,
        Integer posicaoDracmas,
        Integer posicaoDesempenho) {
}
