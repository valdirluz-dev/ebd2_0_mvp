package br.com.ebd2.acesso.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.acesso.dto.LoginRequest;
import br.com.ebd2.acesso.dto.LoginResponse;
import br.com.ebd2.acesso.dto.MeResponse;
import br.com.ebd2.acesso.dto.TokensResponse;
import br.com.ebd2.acesso.dto.TrocarSenhaRequest;
import br.com.ebd2.acesso.dto.UsuarioLoginResponse;
import br.com.ebd2.acesso.repository.SessaoRepository;
import br.com.ebd2.comum.security.JwtService;
import br.com.ebd2.comum.security.RevokedSessionRegistry;
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.usuario.model.Usuario;
import br.com.ebd2.usuario.repository.UsuarioRepository;
import br.com.ebd2.comum.parametro.ParametroService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private static final long REFRESH_DIAS = 30;
    private static final String CREDENCIAIS_INVALIDAS = "Usuário ou senha inválidos";

    private final UsuarioRepository usuarios;
    private final SessaoRepository sessoes;
    private final AuthWriteService writes;
    private final JwtService jwtService;
    private final RevokedSessionRegistry revokedSessions;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);
    private final SecureRandom secureRandom = new SecureRandom();
    private final String hashFicticio;
    private final ParametroService parametros;
    private final int tentativasPadrao;
    private final int bloqueioPadrao;

    public AuthService(UsuarioRepository usuarios, SessaoRepository sessoes, AuthWriteService writes,
            JwtService jwtService, RevokedSessionRegistry revokedSessions,
            @Value("${LOGIN_TENTATIVAS_MAX:5}") int tentativasMax,
            @Value("${LOGIN_BLOQUEIO_MINUTOS:30}") int bloqueioMinutos) {
        this.usuarios = usuarios;
        this.sessoes = sessoes;
        this.writes = writes;
        this.jwtService = jwtService;
        this.revokedSessions = revokedSessions;
        this.parametros = null;
        this.tentativasPadrao = tentativasMax;
        this.bloqueioPadrao = bloqueioMinutos;
        this.hashFicticio = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    @Autowired
    public AuthService(UsuarioRepository usuarios, SessaoRepository sessoes, AuthWriteService writes,
            JwtService jwtService, RevokedSessionRegistry revokedSessions,
            ParametroService parametros) {
        this.usuarios = usuarios;
        this.sessoes = sessoes;
        this.writes = writes;
        this.jwtService = jwtService;
        this.revokedSessions = revokedSessions;
        this.parametros = parametros;
        this.tentativasPadrao = 5;
        this.bloqueioPadrao = 30;
        this.hashFicticio = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public LoginResponse login(LoginRequest request) {
        Usuario usuario = usuarios.buscarPorNomeUsuario(request.nomeUsuario()).orElse(null);
        if (usuario == null) {
            passwordEncoder.matches(request.senha(), hashFicticio);
            throw credenciaisInvalidas();
        }
        if (usuario.bloqueadoAte() != null && usuario.bloqueadoAte().isAfter(Instant.now())) {
            throw contaBloqueada(usuario.bloqueadoAte());
        }
        boolean senhaCorreta = passwordEncoder.matches(request.senha(), usuario.senhaHash());
        if (!senhaCorreta || !usuario.ativo()) {
            UsuarioPrincipal ator = principalPara(usuario, null);
            int tentativasMax = parametro("LOGIN_TENTATIVAS_MAX", tentativasPadrao);
            int bloqueioMinutos = parametro("LOGIN_BLOQUEIO_MINUTOS", bloqueioPadrao);
            UsuarioLogado.executarComo(ator,
                    () -> writes.registrarFalhaLogin(usuario.id(), tentativasMax, bloqueioMinutos));
            Usuario atual = usuarios.buscarPorId(usuario.id()).orElse(usuario);
            if (atual.bloqueadoAte() != null && atual.bloqueadoAte().isAfter(Instant.now())) {
                throw contaBloqueada(atual.bloqueadoAte());
            }
            throw credenciaisInvalidas();
        }

        UUID sessaoId = UUID.randomUUID();
        TokenOpaco refresh = novoRefresh();
        UsuarioPrincipal principal = principalPara(usuario, sessaoId);
        var revogadas = UsuarioLogado.executarComo(principal,
                () -> writes.registrarLoginBemSucedido(usuario.id(), sessaoId,
                        hash(refresh.valor()), UUID.randomUUID()));
        revogadas.forEach(revokedSessions::revogar);
        return new LoginResponse(jwtService.emitir(principal), refresh.valor(), "Bearer",
                JwtService.ACCESS_TOKEN_SECONDS,
                new UsuarioLoginResponse(usuario.id(), usuario.nomeUsuario(), usuario.nome(),
                        usuario.perfil(), usuario.deveTrocarSenha(), usuario.fotoUrl(),
                        usuario.backgroundProdutoId(), usuario.backgroundUrl()));
    }

    public TokensResponse refresh(String valor) {
        String hashAnterior = hash(valor);
        var atual = sessoes.buscarRefresh(hashAnterior).orElse(null);
        if (atual == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "REFRESH_INVALIDO", "Refresh token inválido");
        }
        TokenOpaco refreshNovo = novoRefresh();
        UsuarioPrincipal ator = principalPara(atual.usuario(), atual.sessaoId());
        var resultado = UsuarioLogado.executarComo(ator,
                () -> writes.rotacionar(hashAnterior, hash(refreshNovo.valor()), UUID.randomUUID()));

        if (resultado.status() == AuthWriteService.StatusRotacao.JA_USADO) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_JA_USADO", "Refresh token já utilizado");
        }
        if (resultado.status() == AuthWriteService.StatusRotacao.REUTILIZADO) {
            resultado.dados().sessoesRevogadas().forEach(revokedSessions::revogar);
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_REUTILIZADO", "Refresh token reutilizado");
        }
        if (resultado.status() != AuthWriteService.StatusRotacao.SUCESSO) {
            throw erro(HttpStatus.UNAUTHORIZED, "REFRESH_INVALIDO", "Refresh token inválido");
        }
        Usuario usuario = resultado.dados().refresh().usuario();
        UsuarioPrincipal principal = principalPara(usuario, resultado.dados().refresh().sessaoId());
        return tokens(principal, refreshNovo.valor());
    }

    public void logout() {
        UsuarioPrincipal usuario = exigirUsuarioLogado();
        writes.logout(usuario.sessaoId());
        revokedSessions.revogar(usuario.sessaoId());
    }

    public void logoutTodas() {
        UsuarioPrincipal usuario = exigirUsuarioLogado();
        writes.logoutTodas(usuario.id()).forEach(revokedSessions::revogar);
    }

    public TokensResponse trocarSenha(TrocarSenhaRequest request) {
        UsuarioPrincipal principal = exigirUsuarioLogado();
        Usuario usuario = usuarios.buscarPorId(principal.id())
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Usuário não encontrado"));
        if (!passwordEncoder.matches(request.senhaAtual(), usuario.senhaHash())) {
            throw credenciaisInvalidas();
        }
        if (passwordEncoder.matches(request.novaSenha(), usuario.senhaHash())) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A nova senha deve ser diferente da senha atual");
        }
        TokenOpaco refresh = novoRefresh();
        var resultado = writes.trocarSenha(usuario.id(), principal.sessaoId(),
                passwordEncoder.encode(request.novaSenha()), hash(refresh.valor()), UUID.randomUUID());
        resultado.sessoesRevogadas().forEach(revokedSessions::revogar);
        UsuarioPrincipal atualizado = new UsuarioPrincipal(usuario.id(), usuario.nomeUsuario(),
                usuario.perfil(), principal.sessaoId(), false);
        return tokens(atualizado, refresh.valor());
    }

    public MeResponse me() {
        UsuarioPrincipal principal = exigirUsuarioLogado();
        Usuario usuario = usuarios.buscarPorId(principal.id())
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Usuário não encontrado"));
        return new MeResponse(usuario.id(), usuario.nomeUsuario(), usuario.nome(), usuario.perfil(),
                usuario.dataNascimento(), usuario.bio(), usuario.fotoUrl(),
                usuario.backgroundProdutoId(), usuario.backgroundUrl(), usuario.deveTrocarSenha());
    }

    private TokensResponse tokens(UsuarioPrincipal principal, String refresh) {
        return new TokensResponse(jwtService.emitir(principal), refresh, "Bearer",
                JwtService.ACCESS_TOKEN_SECONDS);
    }

    private UsuarioPrincipal exigirUsuarioLogado() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO", "Autenticação necessária");
        }
        return usuario;
    }

    private UsuarioPrincipal principalPara(Usuario usuario, UUID sessaoId) {
        return new UsuarioPrincipal(usuario.id(), usuario.nomeUsuario(), usuario.perfil(),
                sessaoId, usuario.deveTrocarSenha());
    }

    private ErroApiException credenciaisInvalidas() {
        return erro(HttpStatus.UNAUTHORIZED, "CREDENCIAIS_INVALIDAS", CREDENCIAIS_INVALIDAS);
    }

    private ErroApiException contaBloqueada(Instant bloqueadoAte) {
        long minutos = Math.max(1, (long) Math.ceil(Duration.between(Instant.now(), bloqueadoAte).toSeconds() / 60.0));
        return new ErroApiException(HttpStatus.LOCKED, "CONTA_BLOQUEADA", "Conta temporariamente bloqueada",
                Map.of("bloqueadoAte", bloqueadoAte, "minutosRestantes", minutos));
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }

    private TokenOpaco novoRefresh() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return new TokenOpaco(Base64.getUrlEncoder().withoutPadding().encodeToString(bytes));
    }

    private String hash(String valor) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("SHA-256 indisponível", exception);
        }
    }

    private int parametro(String chave, int padrao) {
        return parametros == null ? padrao : parametros.obter(chave);
    }

    private record TokenOpaco(String valor) {
    }
}
