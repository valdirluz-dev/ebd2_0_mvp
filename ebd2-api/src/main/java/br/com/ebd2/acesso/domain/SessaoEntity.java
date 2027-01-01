package br.com.ebd2.acesso.domain;

import java.time.Instant;
import java.util.UUID;

import br.com.ebd2.usuario.domain.UsuarioEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "sessao")
public class SessaoEntity {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private UsuarioEntity usuario;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "expira_em", nullable = false)
    private Instant expiraEm;

    @Column(name = "revogada_em")
    private Instant revogadaEm;

    @Column(name = "motivo_revogacao", length = 20)
    private String motivoRevogacao;

    protected SessaoEntity() {
    }

    public SessaoEntity(UUID id, UsuarioEntity usuario, Instant expiraEm) {
        this.id = id;
        this.usuario = usuario;
        this.expiraEm = expiraEm;
    }

    public UUID getId() {
        return id;
    }

    public UsuarioEntity getUsuario() {
        return usuario;
    }

    public Instant getExpiraEm() {
        return expiraEm;
    }

    public Instant getRevogadaEm() {
        return revogadaEm;
    }
}
