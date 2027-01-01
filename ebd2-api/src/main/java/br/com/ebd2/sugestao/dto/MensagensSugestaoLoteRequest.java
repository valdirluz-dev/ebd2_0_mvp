package br.com.ebd2.sugestao.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

public record MensagensSugestaoLoteRequest(
        @NotEmpty List<@Valid MensagemSugestaoRequest> mensagens) {
}
