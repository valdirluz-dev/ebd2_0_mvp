package br.com.ebd2.imagem.armazenamento;

import java.util.UUID;

public interface ArmazenamentoImagem {

    void salvar(UUID id, String contentType, byte[] conteudo, UUID enviadoPor);

    ImagemArmazenada ler(UUID id);

    boolean existe(UUID id);

    void excluir(UUID id);

    record ImagemArmazenada(String contentType, byte[] conteudo) {
    }
}
