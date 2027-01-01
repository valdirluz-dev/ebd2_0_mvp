package br.com.ebd2.badge.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuario")
public class UsuarioBadgeEntity {

    @Id
    private UUID id;

    @Column(name = "perfil", nullable = false, length = 10)
    private String perfil;

    protected UsuarioBadgeEntity() {
    }

    public UUID getId() {
        return id;
    }
}
