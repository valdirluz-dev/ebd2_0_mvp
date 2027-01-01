package br.com.ebd2.usuario.dto;

import java.util.UUID;
import java.util.List;

import br.com.ebd2.badge.dto.BadgeAlunoResponse;

public record PerfilPublicoResponse(
        UUID id,
        String nomeUsuario,
        String bio,
        String fotoUrl,
        String backgroundUrl,
        Integer posicaoDracmas,
        Integer posicaoDesempenho,
        List<BadgeAlunoResponse> badges) {
}
