package br.com.ebd2.imagem.armazenamento;

import org.springframework.http.HttpStatus;

import br.com.ebd2.comum.web.ErroApiException;

public class ArmazenamentoImagemIndisponivelException extends ErroApiException {

    public ArmazenamentoImagemIndisponivelException(Throwable causa) {
        super(HttpStatus.BAD_GATEWAY, "ARMAZENAMENTO_INDISPONIVEL",
                "O armazenamento de imagens está indisponível");
        initCause(causa);
    }
}
