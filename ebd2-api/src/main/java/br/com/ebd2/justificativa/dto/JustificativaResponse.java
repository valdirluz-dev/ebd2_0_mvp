package br.com.ebd2.justificativa.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record JustificativaResponse(
        UUID id,
        String texto,
        String status,
        Aluno aluno,
        Aula aula,
        int rejeicoes,
        Instant createdAt) {

    public record Aluno(String nomeUsuario, String nome) {
    }

    public record Aula(LocalDate data, String tipo) {
    }
}
