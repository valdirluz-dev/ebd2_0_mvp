package br.com.ebd2.loja.dto;

import java.time.LocalDate;

public record AcessoLojaResponse(
        boolean podeComprar,
        String motivo,
        LocalDate semanaInicio,
        LocalDate semanaFim) {
}
