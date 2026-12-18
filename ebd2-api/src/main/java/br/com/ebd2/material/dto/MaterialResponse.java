package br.com.ebd2.material.dto;

import java.util.UUID;

import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;

public record MaterialResponse(
        UUID id,
        String titulo,
        String descricao,
        CategoriaMaterial categoria,
        TipoConteudo tipoConteudo,
        String url,
        String nomeArquivo,
        String previewUrl,
        Integer ordem,
        boolean ativo,
        Long tamanhoBytes) {
}
