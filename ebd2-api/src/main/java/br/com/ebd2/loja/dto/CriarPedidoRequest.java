package br.com.ebd2.loja.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CriarPedidoRequest(
        @NotEmpty
        @Size(max = 20)
        List<@NotNull @Valid ItemRequest> itens) {

    public record ItemRequest(
            @NotNull UUID produtoId,
            @Min(1) int quantidade) {
    }
}
