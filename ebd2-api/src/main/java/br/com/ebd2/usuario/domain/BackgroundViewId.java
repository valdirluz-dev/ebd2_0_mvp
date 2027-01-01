package br.com.ebd2.usuario.domain;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

public class BackgroundViewId implements Serializable {

    private UUID alunoId;
    private UUID produtoId;

    public BackgroundViewId() {
    }

    public BackgroundViewId(UUID alunoId, UUID produtoId) {
        this.alunoId = alunoId;
        this.produtoId = produtoId;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof BackgroundViewId that)) {
            return false;
        }
        return Objects.equals(alunoId, that.alunoId) && Objects.equals(produtoId, that.produtoId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(alunoId, produtoId);
    }
}
