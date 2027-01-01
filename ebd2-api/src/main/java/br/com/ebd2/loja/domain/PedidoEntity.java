package br.com.ebd2.loja.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pedido")
public class PedidoEntity {

    @Id
    private UUID id;

    @Column(name = "usuario_id", nullable = false)
    private UUID usuarioId;

    @Column(name = "status", nullable = false, length = 10)
    private String status;

    @Column(name = "total_do_pedido", nullable = false, insertable = false, updatable = false)
    private int total;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "comprado_em", insertable = false, updatable = false)
    private Instant compradoEm;

    @Column(name = "entregue_em", insertable = false, updatable = false)
    private Instant entregueEm;

    @Column(name = "cancelado_em")
    private Instant canceladoEm;

    @Column(name = "cancelado_por", length = 10)
    private String canceladoPor;

    protected PedidoEntity() {
    }

    public PedidoEntity(UUID id, UUID usuarioId, String status, Instant createdAt) {
        this.id = id;
        this.usuarioId = usuarioId;
        this.status = status;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getUsuarioId() {
        return usuarioId;
    }

    public String getStatus() {
        return status;
    }

    public int getTotal() {
        return total;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCompradoEm() {
        return compradoEm;
    }

    public Instant getEntregueEm() {
        return entregueEm;
    }

    public Instant getCanceladoEm() {
        return canceladoEm;
    }
}
