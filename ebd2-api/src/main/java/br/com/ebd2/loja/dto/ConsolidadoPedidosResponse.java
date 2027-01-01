package br.com.ebd2.loja.dto;

import java.util.List;
import java.util.UUID;

public record ConsolidadoPedidosResponse(
        List<PorAluno> porAluno,
        List<PorProduto> porProduto) {

    public record PorAluno(
            PedidoResponse.AlunoResponse aluno,
            List<ItemConsolidado> itens) {
    }

    public record ItemConsolidado(String produtoNome, int quantidade) {
    }

    public record PorProduto(UUID produtoId, String nome, int quantidade) {
    }
}
