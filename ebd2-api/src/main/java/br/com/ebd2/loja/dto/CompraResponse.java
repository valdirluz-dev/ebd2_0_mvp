package br.com.ebd2.loja.dto;

import java.util.List;

public record CompraResponse(List<PedidoResponse> pedidos, int saldoApos) {
}
