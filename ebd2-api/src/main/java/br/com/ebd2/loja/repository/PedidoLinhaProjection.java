package br.com.ebd2.loja.repository;

import java.util.UUID;

public interface PedidoLinhaProjection {

    UUID getPedidoId();

    UUID getProdutoId();

    String getProdutoNome();

    String getProdutoTipo();

    int getQuantidade();

    int getPrecoUnitario();

    String getNomeUsuario();
}
