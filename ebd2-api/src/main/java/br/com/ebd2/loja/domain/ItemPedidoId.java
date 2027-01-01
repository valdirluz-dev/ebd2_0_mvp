package br.com.ebd2.loja.domain;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class ItemPedidoId implements Serializable {

    @Column(name = "pedido_id")
    private UUID pedidoId;

    @Column(name = "produto_id")
    private UUID produtoId;

    protected ItemPedidoId() {
    }

    public ItemPedidoId(UUID pedidoId, UUID produtoId) {
        this.pedidoId = pedidoId;
        this.produtoId = produtoId;
    }

    public UUID getPedidoId() {
        return pedidoId;
    }

    public UUID getProdutoId() {
        return produtoId;
    }

    @Override
    public boolean equals(Object other) {
        return this == other || other instanceof ItemPedidoId that
                && Objects.equals(pedidoId, that.pedidoId)
                && Objects.equals(produtoId, that.produtoId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(pedidoId, produtoId);
    }
}
