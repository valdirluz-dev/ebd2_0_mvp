package br.com.ebd2.badge.domain;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class AlunoBadgeId implements Serializable {

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "badge_id", nullable = false)
    private UUID badgeId;

    protected AlunoBadgeId() {
    }

    public AlunoBadgeId(UUID alunoId, UUID badgeId) {
        this.alunoId = alunoId;
        this.badgeId = badgeId;
    }

    public UUID getAlunoId() {
        return alunoId;
    }

    public UUID getBadgeId() {
        return badgeId;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof AlunoBadgeId that)) {
            return false;
        }
        return Objects.equals(alunoId, that.alunoId) && Objects.equals(badgeId, that.badgeId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(alunoId, badgeId);
    }
}
