package br.com.ebd2.acesso.dto;

import java.time.LocalDate;
import java.util.UUID;

public record MeResponse(
        UUID id,
        String nomeUsuario,
        String nome,
        String perfil,
        LocalDate dataNascimento,
        String bio,
        String fotoUrl,
        UUID backgroundProdutoId,
        String backgroundUrl,
        boolean deveTrocarSenha) {
}
