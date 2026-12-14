package br.com.ebd2.comum.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtService {

    public static final long ACCESS_TOKEN_SECONDS = 900;
    private static final String ALGORITHM = "HmacSHA256";
    private static final String HEADER = Base64.getUrlEncoder().withoutPadding()
            .encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));

    private final byte[] chave;
    private final JsonMapper jsonMapper;

    public JwtService(@Value("${app.JWT_SECRET}") String segredo, JsonMapper jsonMapper) {
        if (segredo.length() < 32) {
            throw new IllegalArgumentException("JWT_SECRET deve possuir ao menos 32 caracteres");
        }
        this.chave = segredo.getBytes(StandardCharsets.UTF_8);
        this.jsonMapper = jsonMapper;
    }

    public String emitir(UsuarioPrincipal usuario) {
        Instant agora = Instant.now();
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", usuario.id().toString());
        claims.put("perfil", usuario.perfil());
        claims.put("sid", usuario.sessaoId().toString());
        claims.put("pwd", usuario.deveTrocarSenha());
        claims.put("iat", agora.getEpochSecond());
        claims.put("exp", agora.plusSeconds(ACCESS_TOKEN_SECONDS).getEpochSecond());
        try {
            String payload = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(jsonMapper.writeValueAsBytes(claims));
            String assinatura = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(assinar(HEADER + "." + payload));
            return HEADER + "." + payload + "." + assinatura;
        } catch (Exception exception) {
            throw new IllegalStateException("Não foi possível emitir o token de acesso", exception);
        }
    }

    public UsuarioPrincipal validar(String token) {
        try {
            String[] partes = token.split("\\.", -1);
            if (partes.length != 3 || !HEADER.equals(partes[0])) {
                return null;
            }
            byte[] assinatura = Base64.getUrlDecoder().decode(partes[2]);
            if (!java.security.MessageDigest.isEqual(assinar(partes[0] + "." + partes[1]), assinatura)) {
                return null;
            }
            Map<String, Object> claims = jsonMapper.readValue(
                    Base64.getUrlDecoder().decode(partes[1]), new TypeReference<>() {});
            long expiraEm = ((Number) claims.get("exp")).longValue();
            if (Instant.now().getEpochSecond() >= expiraEm) {
                return null;
            }
            return new UsuarioPrincipal(
                    UUID.fromString((String) claims.get("sub")),
                    "",
                    (String) claims.get("perfil"),
                    UUID.fromString((String) claims.get("sid")),
                    Boolean.TRUE.equals(claims.get("pwd")));
        } catch (Exception exception) {
            return null;
        }
    }

    public boolean expirado(String token) {
        try {
            String[] partes = token.split("\\.", -1);
            if (partes.length != 3 || !HEADER.equals(partes[0])) {
                return false;
            }
            byte[] assinatura = Base64.getUrlDecoder().decode(partes[2]);
            if (!java.security.MessageDigest.isEqual(assinar(partes[0] + "." + partes[1]), assinatura)) {
                return false;
            }
            Map<String, Object> claims = jsonMapper.readValue(
                    Base64.getUrlDecoder().decode(partes[1]), new TypeReference<>() {});
            return Instant.now().getEpochSecond() >= ((Number) claims.get("exp")).longValue();
        } catch (Exception exception) {
            return false;
        }
    }

    private byte[] assinar(String conteudo) throws GeneralSecurityException {
        Mac mac = Mac.getInstance(ALGORITHM);
        mac.init(new SecretKeySpec(chave, ALGORITHM));
        return mac.doFinal(conteudo.getBytes(StandardCharsets.US_ASCII));
    }
}
