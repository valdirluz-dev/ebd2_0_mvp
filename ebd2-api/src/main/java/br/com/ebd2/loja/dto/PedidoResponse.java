package br.com.ebd2.loja.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PedidoResponse(
        UUID id,
        String tipo,
        String status,
        int totalDoPedido,
        List<ItemResponse> itens,
        List<HistoricoResponse> historico,
        AlunoResponse aluno,
        Instant createdAt) {

    public record ItemResponse(
            ProdutoResponse produto,
            int quantidade,
            int precoUnitarioDracmas) {
    }

    public record ProdutoResponse(UUID id, String nome, String tipo) {
    }

    public record HistoricoResponse(String status, Instant em) {
    }

    public record AlunoResponse(UUID id, String nomeUsuario) {
    }
}
