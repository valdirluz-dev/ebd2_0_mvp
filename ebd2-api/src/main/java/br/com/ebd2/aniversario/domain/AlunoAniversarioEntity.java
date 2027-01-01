package br.com.ebd2.aniversario.domain;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "usuario")
public class AlunoAniversarioEntity {

    @Id
    private UUID id;

    @Column(name = "data_nascimento")
    private LocalDate dataNascimento;

    @Column(name = "perfil", nullable = false, length = 10)
    private String perfil;

    @Column(name = "saldo_dracmas", nullable = false)
    private int saldoDracmas;

    @Column(name = "ativo", nullable = false)
    private boolean ativo;

    protected AlunoAniversarioEntity() {
    }

    public UUID getId() {
        return id;
    }

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public int getSaldoDracmas() {
        return saldoDracmas;
    }

    public boolean isAtivo() {
        return ativo;
    }
}
