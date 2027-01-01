package br.com.ebd2.usuario.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import br.com.ebd2.loja.domain.ProdutoEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuario")
public class UsuarioEntity {

    @Id
    private UUID id;

    @Column(name = "nome_usuario", nullable = false, length = 30)
    private String nomeUsuario;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "data_nascimento")
    private LocalDate dataNascimento;

    @Column(name = "perfil", nullable = false, length = 10)
    private String perfil;

    @Column(name = "senha_hash", nullable = false, length = 255)
    private String senhaHash;

    @Column(name = "deve_trocar_senha", nullable = false)
    private boolean deveTrocarSenha;

    @Column(name = "tentativas_login_falhas", nullable = false)
    private short tentativasLoginFalhas;

    @Column(name = "bloqueado_ate")
    private Instant bloqueadoAte;

    @Column(name = "foto_caminho", length = 255)
    private String fotoCaminho;

    @Column(name = "bio", length = 500)
    private String bio;

    @Column(name = "saldo_dracmas", nullable = false)
    private int saldoDracmas;

    @Column(name = "background_produto_id")
    private UUID backgroundProdutoId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "background_produto_id", insertable = false, updatable = false)
    private ProdutoEntity backgroundProduto;

    @Column(name = "ativo", nullable = false)
    private boolean ativo;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected UsuarioEntity() {
    }

    public UsuarioEntity(UUID id, String nomeUsuario, String nome, String perfil, String senhaHash,
            LocalDate dataNascimento) {
        this.id = id;
        this.nomeUsuario = nomeUsuario;
        this.nome = nome;
        this.perfil = perfil;
        this.senhaHash = senhaHash;
        this.dataNascimento = dataNascimento;
        this.deveTrocarSenha = true;
        this.ativo = true;
    }

    public UUID getId() {
        return id;
    }

    public String getNomeUsuario() {
        return nomeUsuario;
    }

    public String getNome() {
        return nome;
    }

    public String getPerfil() {
        return perfil;
    }

    public String getSenhaHash() {
        return senhaHash;
    }

    public boolean isDeveTrocarSenha() {
        return deveTrocarSenha;
    }

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public String getBio() {
        return bio;
    }

    public String getFotoCaminho() {
        return fotoCaminho;
    }

    public UUID getBackgroundProdutoId() {
        return backgroundProdutoId;
    }

    public ProdutoEntity getBackgroundProduto() {
        return backgroundProduto;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public int getTentativasLoginFalhas() {
        return tentativasLoginFalhas;
    }

    public Instant getBloqueadoAte() {
        return bloqueadoAte;
    }

    public int getSaldoDracmas() {
        return saldoDracmas;
    }
}
