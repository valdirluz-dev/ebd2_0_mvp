package br.com.ebd2.acesso.dto;

import java.util.UUID;

public record UsuarioLoginResponse(
        UUID id,
        String nomeUsuario,
        String nome,
        String perfil,
        boolean deveTrocarSenha,
        String fotoUrl,
        UUID backgroundProdutoId,
        String backgroundUrl) {
}
