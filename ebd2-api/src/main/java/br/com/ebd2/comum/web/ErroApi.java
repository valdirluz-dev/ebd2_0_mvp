package br.com.ebd2.comum.web;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;

public record ErroApi(
        Instant timestamp,
        int status,
        String error,
        String codigo,
        String message,
        String path,
        List<ErroCampo> erros,
        Map<String, Object> detalhes) {

    public static ErroApi criar(HttpStatus status, String codigo, String mensagem, String path,
            List<ErroCampo> erros, Map<String, Object> detalhes) {
        return new ErroApi(Instant.now(), status.value(), status.name(), codigo, mensagem, path, erros, detalhes);
    }

    public record ErroCampo(String campo, String mensagem) {
    }
}
