package br.com.ebd2.material.armazenamento;

import java.util.UUID;
import java.util.List;
import java.util.Map;

public interface ArmazenamentoArquivo {

    UUID salvar(byte[] conteudo);

    byte[] ler(UUID id);

    String lerHash(UUID id);

    Map<UUID, Long> tamanhos(List<UUID> ids);

    void excluir(UUID id);
}
