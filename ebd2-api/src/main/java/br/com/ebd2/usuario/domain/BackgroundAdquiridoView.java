package br.com.ebd2.usuario.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "vw_backgrounds_do_aluno")
@IdClass(BackgroundViewId.class)
public class BackgroundAdquiridoView {

    @Id
    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Id
    @Column(name = "produto_id", nullable = false)
    private UUID produtoId;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "imagem_url", length = 500)
    private String imagemUrl;

    protected BackgroundAdquiridoView() {
    }

    public UUID getAlunoId() {
        return alunoId;
    }

    public UUID getProdutoId() {
        return produtoId;
    }

    public String getNome() {
        return nome;
    }

    public String getImagemUrl() {
        return imagemUrl;
    }
}
