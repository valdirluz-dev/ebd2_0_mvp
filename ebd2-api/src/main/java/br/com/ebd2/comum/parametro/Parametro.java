package br.com.ebd2.comum.parametro;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "parametro")
public class Parametro {

    @Id
    @Column(name = "chave", nullable = false, length = 50)
    private String chave;

    @Column(name = "valor", nullable = false)
    private int valor;

    @Column(name = "descricao", nullable = false, length = 255)
    private String descricao;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected Parametro() {
    }

    public String getChave() {
        return chave;
    }

    public int getValor() {
        return valor;
    }

    public String getDescricao() {
        return descricao;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setValor(int valor) {
        this.valor = valor;
    }
}
