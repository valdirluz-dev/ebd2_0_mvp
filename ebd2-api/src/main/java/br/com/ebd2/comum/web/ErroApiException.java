package br.com.ebd2.comum.web;

import java.util.Map;

import org.springframework.http.HttpStatus;

public class ErroApiException extends RuntimeException {

    private final HttpStatus status;
    private final String codigo;
    private final Map<String, Object> detalhes;

    public ErroApiException(HttpStatus status, String codigo, String mensagem) {
        this(status, codigo, mensagem, Map.of());
    }

    public ErroApiException(HttpStatus status, String codigo, String mensagem, Map<String, Object> detalhes) {
        super(mensagem);
        this.status = status;
        this.codigo = codigo;
        this.detalhes = Map.copyOf(detalhes);
    }

    public HttpStatus status() {
        return status;
    }

    public String codigo() {
        return codigo;
    }

    public Map<String, Object> detalhes() {
        return detalhes;
    }
}
