package br.com.ebd2.loja.dto;

import java.util.UUID;

public record ProdutoResponse(
        UUID id,
        String nome,
        String descricao,
        String tipo,
        Integer precoDracmas,
        String situacaoPreco,
        String imagemUrl,
        boolean ativo,
        Boolean jaAdquirido) {
}
