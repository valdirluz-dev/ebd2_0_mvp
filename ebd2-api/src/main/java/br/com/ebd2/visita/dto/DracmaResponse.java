package br.com.ebd2.visita.dto;

public record DracmaResponse(
        boolean noTop3,
        int limite,
        int concedidos,
        Integer extrasRestantes) {
}
