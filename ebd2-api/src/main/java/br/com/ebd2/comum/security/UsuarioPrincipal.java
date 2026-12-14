package br.com.ebd2.comum.security;

import java.security.Principal;
import java.util.UUID;

public record UsuarioPrincipal(UUID id, String nomeUsuario, String perfil, UUID sessaoId,
        boolean deveTrocarSenha) implements Principal {

    @Override
    public String getName() {
        return nomeUsuario;
    }
}
