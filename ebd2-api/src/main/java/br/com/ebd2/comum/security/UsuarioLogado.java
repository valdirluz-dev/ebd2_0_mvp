package br.com.ebd2.comum.security;

import java.util.UUID;
import java.util.function.Supplier;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

public final class UsuarioLogado {

    private UsuarioLogado() {
    }

    public static UUID idOuNulo() {
        Object principal = principalAtual();
        return principal instanceof UsuarioPrincipal usuario ? usuario.id() : null;
    }

    public static UsuarioPrincipal usuarioAtual() {
        Object principal = principalAtual();
        return principal instanceof UsuarioPrincipal usuario ? usuario : null;
    }

    public static <T> T executarComo(UsuarioPrincipal usuario, Supplier<T> operacao) {
        SecurityContext anterior = SecurityContextHolder.getContext();
        SecurityContext temporario = SecurityContextHolder.createEmptyContext();
        temporario.setAuthentication(new UsernamePasswordAuthenticationToken(
                usuario, null, java.util.List.of()));
        SecurityContextHolder.setContext(temporario);
        try {
            return operacao.get();
        } finally {
            SecurityContextHolder.setContext(anterior);
        }
    }

    public static void executarComo(UsuarioPrincipal usuario, Runnable operacao) {
        executarComo(usuario, () -> {
            operacao.run();
            return null;
        });
    }

    private static Object principalAtual() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null || !authentication.isAuthenticated() ? null : authentication.getPrincipal();
    }
}
