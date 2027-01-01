package br.com.ebd2.notificacao.dto;

import java.util.UUID;

public record EnviarMensagemRequest(UUID destinatarioId, Boolean turma, String mensagem) {
}
