package br.com.ebd2.notificacao.service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.dto.NotificacaoResponse;
import br.com.ebd2.notificacao.repository.NotificacaoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificacaoService {

    private static final Set<String> TIPOS = Set.of(
            "DRACMAS", "JUSTIFICATIVA", "PEDIDO", "VISITANTE", "MENSAGEM");

    private final NotificacaoRepository repository;

    public NotificacaoService(NotificacaoRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void notificar(UUID destinatarioId, String tipo, String titulo, String mensagem,
            String referenciaTipo, UUID referenciaId) {
        if (tipo == null || !TIPOS.contains(tipo)) {
            throw new IllegalArgumentException("Tipo de notificação inválido");
        }
        if ((referenciaTipo == null) != (referenciaId == null)) {
            throw new IllegalArgumentException("Referência deve ter tipo e identificador");
        }
        repository.criar(destinatarioId, tipo, titulo, mensagem, referenciaTipo, referenciaId);
    }

    @Transactional(readOnly = true)
    public List<NotificacaoResponse> listar(UUID destinatarioId) {
        return repository.listar(destinatarioId);
    }

    @Transactional(readOnly = true)
    public long contarNaoLidas(UUID destinatarioId) {
        return repository.contarNaoLidas(destinatarioId);
    }

    @Transactional
    public void marcarLida(UUID id, UUID destinatarioId) {
        if (!repository.marcarLida(id, destinatarioId)) {
            throw new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                    "Notificação não encontrada");
        }
    }

    @Transactional
    public void marcarTodasLidas(UUID destinatarioId) {
        repository.marcarTodasLidas(destinatarioId);
    }
}
