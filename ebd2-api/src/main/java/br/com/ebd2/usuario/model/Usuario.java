package br.com.ebd2.usuario.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record Usuario(
        UUID id,
        String nomeUsuario,
        String nome,
        String perfil,
        String senhaHash,
        boolean deveTrocarSenha,
        LocalDate dataNascimento,
        String bio,
        String fotoUrl,
        UUID backgroundProdutoId,
        String backgroundUrl,
        boolean ativo,
        int tentativasLogin,
        Instant bloqueadoAte) {
}
