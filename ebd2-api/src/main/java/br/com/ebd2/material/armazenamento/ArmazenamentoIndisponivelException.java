package br.com.ebd2.material.armazenamento;

import org.springframework.http.HttpStatus;

import br.com.ebd2.comum.web.ErroApiException;

public class ArmazenamentoIndisponivelException extends ErroApiException {

    public ArmazenamentoIndisponivelException(Throwable causa) {
        super(HttpStatus.BAD_GATEWAY, "ARMAZENAMENTO_INDISPONIVEL",
                "O armazenamento de arquivos está indisponível");
        initCause(causa);
    }
}
