package br.com.ebd2.acesso.dto;

public record LoginResponse(
        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresIn,
        UsuarioLoginResponse usuario) {
}
