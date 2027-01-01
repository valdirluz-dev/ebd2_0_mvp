package br.com.ebd2.badge.domain;

import java.time.Instant;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import jakarta.persistence.Column;

@Entity
@Table(name = "aluno_badge")
public class AlunoBadge {

    @EmbeddedId
    private AlunoBadgeId id;

    @MapsId("badgeId")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "badge_id", nullable = false)
    private Badge badge;

    @Column(name = "concedido_em", nullable = false, insertable = false)
    private Instant concedidoEm;

    @Column(name = "removido_em")
    private Instant removidoEm;

    protected AlunoBadge() {
    }

    public AlunoBadge(AlunoBadgeId id, Badge badge) {
        this.id = id;
        this.badge = badge;
    }

    public Instant getRemovidoEm() {
        return removidoEm;
    }
}
