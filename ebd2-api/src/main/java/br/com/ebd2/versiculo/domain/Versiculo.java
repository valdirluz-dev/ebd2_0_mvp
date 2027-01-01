package br.com.ebd2.versiculo.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "versiculo")
public class Versiculo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "texto", nullable = false, columnDefinition = "text")
    private String texto;

    @Column(name = "referencia", nullable = false, length = 60)
    private String referencia;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    protected Versiculo() {
    }

    public UUID getId() {
        return id;
    }

    public String getTexto() {
        return texto;
    }

    public String getReferencia() {
        return referencia;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
