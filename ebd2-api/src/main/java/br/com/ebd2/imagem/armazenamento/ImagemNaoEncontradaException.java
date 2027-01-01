package br.com.ebd2.imagem.armazenamento;

import org.springframework.http.HttpStatus;

import br.com.ebd2.comum.web.ErroApiException;

public class ImagemNaoEncontradaException extends ErroApiException {

    public ImagemNaoEncontradaException() {
        super(HttpStatus.NOT_FOUND, "IMAGEM_NAO_ENCONTRADA", "Imagem não encontrada");
    }
}
