package br.com.ebd2.material.armazenamento;

import java.util.UUID;
import java.util.List;
import java.util.Map;

import br.com.ebd2.material.TipoConteudo;

public interface ArmazenamentoArquivo {

    UUID salvar(TipoConteudo tipo, byte[] conteudo);

    byte[] ler(UUID id);

    String lerHash(UUID id);

    Map<UUID, Long> tamanhos(List<UUID> ids);

    void excluir(UUID id);
}
