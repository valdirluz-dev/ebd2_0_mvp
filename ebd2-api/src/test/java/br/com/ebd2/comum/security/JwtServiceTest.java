package br.com.ebd2.comum.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Base64;
import java.util.UUID;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @Test
    void emitsAndValidatesHs256TokenWithRequiredClaimsAndLifetime() throws Exception {
        JwtService jwtService = new JwtService("uma-chave-de-teste-com-mais-de-32-caracteres", jsonMapper);
        UUID usuarioId = UUID.randomUUID();
        UUID sessaoId = UUID.randomUUID();
        UsuarioPrincipal principal = new UsuarioPrincipal(usuarioId, "professor", "PROFESSOR", sessaoId, true);

        String token = jwtService.emitir(principal);
        String[] partes = token.split("\\.");
        var claims = jsonMapper.readValue(Base64.getUrlDecoder().decode(partes[1]),
                new TypeReference<java.util.Map<String, Object>>() {});

        assertEquals("HS256", jsonMapper.readTree(Base64.getUrlDecoder().decode(partes[0]))
                .get("alg").stringValue());
        assertEquals(usuarioId.toString(), claims.get("sub"));
        assertEquals("PROFESSOR", claims.get("perfil"));
        assertEquals(sessaoId.toString(), claims.get("sid"));
        assertEquals(true, claims.get("pwd"));
        assertEquals(JwtService.ACCESS_TOKEN_SECONDS,
                ((Number) claims.get("exp")).longValue() - ((Number) claims.get("iat")).longValue());
        assertNotNull(jwtService.validar(token));
        assertFalse(jwtService.expirado(token));

        String assinaturaInvalida = partes[0] + "." + partes[1] + "." + Base64.getUrlEncoder()
                .withoutPadding().encodeToString("invalid".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        assertNull(jwtService.validar(assinaturaInvalida));
        assertFalse(jwtService.expirado(assinaturaInvalida));
        assertTrue(jwtService.validar(token).deveTrocarSenha());
    }
}
