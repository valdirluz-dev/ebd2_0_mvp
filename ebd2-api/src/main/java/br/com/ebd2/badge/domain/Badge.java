package br.com.ebd2.badge.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "badge")
public class Badge {

    @Id
    private UUID id;

    @Column(name = "codigo", length = 40)
    private String codigo;

    @Column(name = "nome", nullable = false, length = 60)
    private String nome;

    @Column(name = "descricao", length = 255)
    private String descricao;

    @Column(name = "imagem_caminho", length = 255)
    private String imagemCaminho;

    @Column(name = "automatico", nullable = false)
    private boolean automatico;

    protected Badge() {
    }

    public Badge(UUID id, String nome, String descricao, String imagemCaminho) {
        this.id = id;
        this.nome = nome;
        this.descricao = descricao;
        this.imagemCaminho = imagemCaminho;
    }

    public UUID getId() {
        return id;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getNome() {
        return nome;
    }

    public String getDescricao() {
        return descricao;
    }

    public String getImagemCaminho() {
        return imagemCaminho;
    }

    public boolean isAutomatico() {
        return automatico;
    }

    public void atualizar(String nome, String descricao, String imagemCaminho) {
        this.nome = nome;
        this.descricao = descricao;
        this.imagemCaminho = imagemCaminho;
    }

    public void atualizarImagem(String imagemCaminho) {
        this.imagemCaminho = imagemCaminho;
    }
}
