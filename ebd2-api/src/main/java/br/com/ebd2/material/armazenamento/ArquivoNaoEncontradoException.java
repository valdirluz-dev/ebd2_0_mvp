package br.com.ebd2.material.armazenamento;

import java.util.UUID;

import org.springframework.http.HttpStatus;

import br.com.ebd2.comum.web.ErroApiException;

public class ArquivoNaoEncontradoException extends ErroApiException {

    public ArquivoNaoEncontradoException(UUID id) {
        super(HttpStatus.NOT_FOUND, "ARQUIVO_NAO_ENCONTRADO",
                "Arquivo não encontrado");
    }
}
