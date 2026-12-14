package br.com.ebd2.notificacao.service;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.dto.NotificacaoResponse;
import br.com.ebd2.notificacao.repository.NotificacaoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificacaoService {

    private final NotificacaoRepository repository;

    public NotificacaoService(NotificacaoRepository repository) {
        this.repository = repository;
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
