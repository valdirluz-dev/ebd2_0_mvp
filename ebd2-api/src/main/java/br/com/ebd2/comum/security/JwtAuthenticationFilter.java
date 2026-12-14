package br.com.ebd2.comum.security;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import br.com.ebd2.comum.web.ErroApi;
import tools.jackson.databind.json.JsonMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final RevokedSessionRegistry revokedSessions;
    private final JsonMapper jsonMapper;

    public JwtAuthenticationFilter(JwtService jwtService, RevokedSessionRegistry revokedSessions,
            JsonMapper jsonMapper) {
        this.jwtService = jwtService;
        this.revokedSessions = revokedSessions;
        this.jsonMapper = jsonMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String authorization = request.getHeader("Authorization");
        if (authorization == null) {
            chain.doFilter(request, response);
            return;
        }
        if (!authorization.startsWith("Bearer ") || authorization.length() <= 7) {
            escreverErro(request, response, HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Token ausente ou inválido", Map.of());
            return;
        }
        UsuarioPrincipal token = jwtService.validar(authorization.substring(7));
        if (token == null) {
            String codigo = jwtService.expirado(authorization.substring(7))
                    ? "TOKEN_EXPIRADO" : "TOKEN_AUSENTE_OU_INVALIDO";
            escreverErro(request, response, HttpStatus.UNAUTHORIZED, codigo,
                    "Token inválido ou expirado", Map.of());
            return;
        }
        if (revokedSessions.estaRevogada(token.sessaoId())) {
            escreverErro(request, response, HttpStatus.UNAUTHORIZED, "SESSAO_REVOGADA",
                    "Sessão revogada", Map.of());
            return;
        }
        UsuarioPrincipal principal = new UsuarioPrincipal(token.id(), token.nomeUsuario(), token.perfil(),
                token.sessaoId(), token.deveTrocarSenha());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + token.perfil()))));
        if (token.deveTrocarSenha() && !rotaPermitidaDuranteTroca(request)) {
            escreverErro(request, response, HttpStatus.FORBIDDEN, "TROCA_SENHA_OBRIGATORIA",
                    "É necessário trocar a senha antes de continuar", Map.of());
            SecurityContextHolder.clearContext();
            return;
        }
        chain.doFilter(request, response);
    }

    private boolean rotaPermitidaDuranteTroca(HttpServletRequest request) {
        String path = request.getRequestURI();
        return ("POST".equals(request.getMethod())
                        && ("/api/v1/auth/trocar-senha".equals(path)
                        || "/api/v1/auth/logout".equals(path)
                        || "/api/v1/auth/logout-todas".equals(path)))
                || ("GET".equals(request.getMethod()) && "/api/v1/me".equals(path));
    }

    private void escreverErro(HttpServletRequest request, HttpServletResponse response, HttpStatus status,
            String codigo, String mensagem, Map<String, Object> detalhes) throws IOException {
        response.setStatus(status.value());
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        ErroApi erro = ErroApi.criar(status, codigo, mensagem, request.getRequestURI(), List.of(), detalhes);
        jsonMapper.writeValue(response.getOutputStream(), erro);
    }
}
