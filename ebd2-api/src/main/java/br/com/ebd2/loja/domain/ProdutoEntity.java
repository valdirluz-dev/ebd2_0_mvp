package br.com.ebd2.loja.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "produto")
public class ProdutoEntity {

    @Id
    private UUID id;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "descricao", length = 500)
    private String descricao;

    @Column(name = "tipo", nullable = false, length = 7)
    private String tipo;

    @Column(name = "preco")
    private Integer preco;

    @Column(name = "imagem_url", length = 500)
    private String imagemUrl;

    @Column(name = "ativo", nullable = false)
    private boolean ativo;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected ProdutoEntity() {
    }

    public UUID getId() {
        return id;
    }

    public String getImagemUrl() {
        return imagemUrl;
    }
}
