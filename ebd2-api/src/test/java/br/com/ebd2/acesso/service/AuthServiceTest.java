package br.com.ebd2.acesso.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.acesso.dto.LoginRequest;
import br.com.ebd2.acesso.repository.SessaoRepository;
import br.com.ebd2.comum.security.JwtService;
import br.com.ebd2.comum.security.RevokedSessionRegistry;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.usuario.model.Usuario;
import br.com.ebd2.usuario.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AuthServiceTest {

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final SessaoRepository sessoes = mock(SessaoRepository.class);
    private final AuthWriteService writes = mock(AuthWriteService.class);
    private final JwtService jwtService = mock(JwtService.class);
    private final RevokedSessionRegistry revokedSessions = mock(RevokedSessionRegistry.class);
    private final org.springframework.security.crypto.password.PasswordEncoder encoder =
            new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(10);
    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(usuarios, sessoes, writes, jwtService, revokedSessions, 5, 30);
    }

    @Test
    void unknownUserAndWrongPasswordShareGenericCredentialsError() {
        when(usuarios.buscarPorNomeUsuario("inexistente")).thenReturn(Optional.empty());

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> authService.login(new LoginRequest("inexistente", "senha-incorreta")));

        assertEquals("CREDENCIAIS_INVALIDAS", erro.codigo());
        assertEquals(401, erro.status().value());
    }

    @Test
    void failedLoginIncrementsAttemptsAndReturnsGenericCredentialsError() {
        UUID id = UUID.randomUUID();
        Usuario usuario = usuario(id, encoder.encode("senha-correta"), 4, null);
        when(usuarios.buscarPorNomeUsuario("aluno")).thenReturn(Optional.of(usuario));
        when(usuarios.buscarPorId(id)).thenReturn(Optional.of(usuario));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> authService.login(new LoginRequest("aluno", "senha-errada")));

        assertEquals("CREDENCIAIS_INVALIDAS", erro.codigo());
        verify(writes).registrarFalhaLogin(id, 5, 30);
    }

    @Test
    void returnsLockedStatusOnceFifthFailureHasStartedTheBlock() {
        UUID id = UUID.randomUUID();
        Instant bloqueadoAte = Instant.now().plusSeconds(30 * 60);
        Usuario antesDaFalha = usuario(id, encoder.encode("senha-correta"), 4, null);
        Usuario bloqueado = usuario(id, antesDaFalha.senhaHash(), 5, bloqueadoAte);
        when(usuarios.buscarPorNomeUsuario("aluno")).thenReturn(Optional.of(antesDaFalha));
        when(usuarios.buscarPorId(id)).thenReturn(Optional.of(bloqueado));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> authService.login(new LoginRequest("aluno", "senha-errada")));

        assertEquals("CONTA_BLOQUEADA", erro.codigo());
        assertEquals(423, erro.status().value());
        assertEquals(30L, erro.detalhes().get("minutosRestantes"));
    }

    private Usuario usuario(UUID id, String hash, int tentativas, Instant bloqueadoAte) {
        return new Usuario(id, "aluno", "Nome", "ALUNO", hash, false,
                null, null, null, null, null, true, tentativas, bloqueadoAte);
    }
}
