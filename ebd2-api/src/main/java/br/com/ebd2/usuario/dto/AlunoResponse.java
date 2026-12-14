package br.com.ebd2.usuario.dto;

import java.time.LocalDate;
import java.util.UUID;

public record AlunoResponse(
        UUID id,
        String nomeUsuario,
        String nome,
        LocalDate dataNascimento,
        String bio,
        String fotoUrl,
        boolean ativo,
        int saldo) {
}
