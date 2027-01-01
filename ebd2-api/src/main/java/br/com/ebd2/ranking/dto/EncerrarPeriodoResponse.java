package br.com.ebd2.ranking.dto;

import java.util.List;
import java.util.UUID;

public record EncerrarPeriodoResponse(List<BadgeConcedido> badgesConcedidos) {

    public record BadgeConcedido(UUID alunoId, String nomeUsuario, List<String> badges) {
    }
}
