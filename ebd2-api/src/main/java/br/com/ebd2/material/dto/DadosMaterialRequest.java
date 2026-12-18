package br.com.ebd2.material.dto;

import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DadosMaterialRequest(
        @NotBlank String titulo,
        String descricao,
        @NotNull CategoriaMaterial categoria,
        @NotNull TipoConteudo tipoConteudo,
        String url,
        String nomeArquivo,
        String previewUrl,
        Integer ordem,
        Boolean ativo) {
}
