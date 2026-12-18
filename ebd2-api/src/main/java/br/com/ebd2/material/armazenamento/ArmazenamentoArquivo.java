package br.com.ebd2.material.armazenamento;

import java.util.UUID;

public interface ArmazenamentoArquivo {

    UUID salvar(byte[] conteudo);

    byte[] ler(UUID id);

    String lerHash(UUID id);

    void excluir(UUID id);
}
