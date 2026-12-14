package br.com.ebd2.acesso.dto;

public record TokensResponse(String accessToken, String refreshToken, String tokenType, long expiresIn) {
}
