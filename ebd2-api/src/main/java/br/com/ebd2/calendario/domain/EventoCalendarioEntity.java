package br.com.ebd2.calendario.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "evento_calendario")
public class EventoCalendarioEntity {

    @Id
    private UUID id;

    @Column(name = "titulo", nullable = false, length = 100)
    private String titulo;

    @Column(name = "data", nullable = false)
    private LocalDate data;

    @Column(name = "descricao", length = 500)
    private String descricao;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "cor", length = 7)
    private String cor;

    @Column(name = "categoria", length = 40)
    private String categoria;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected EventoCalendarioEntity() {
    }

    public EventoCalendarioEntity(
            UUID id, String titulo, LocalDate data, String descricao, String cor, String categoria) {
        this.id = id;
        this.titulo = titulo;
        this.data = data;
        this.descricao = descricao;
        this.cor = cor;
        this.categoria = categoria;
    }

    public UUID getId() {
        return id;
    }

    public String getTitulo() {
        return titulo;
    }

    public LocalDate getData() {
        return data;
    }

    public String getDescricao() {
        return descricao;
    }

    public String getCor() {
        return cor;
    }

    public String getCategoria() {
        return categoria;
    }
}
