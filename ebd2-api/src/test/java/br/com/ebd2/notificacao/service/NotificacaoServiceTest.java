package br.com.ebd2.notificacao.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.repository.NotificacaoRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class NotificacaoServiceTest {

    private final NotificacaoRepository repository = Mockito.mock(NotificacaoRepository.class);
    private final NotificacaoService service = new NotificacaoService(repository);

    @Test
    void naoRevelaNotificacaoDeOutroDestinatario() {
        UUID notificacaoId = UUID.randomUUID();
        UUID destinatarioId = UUID.randomUUID();
        when(repository.marcarLida(notificacaoId, destinatarioId)).thenReturn(false);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.marcarLida(notificacaoId, destinatarioId));

        assertEquals(HttpStatus.NOT_FOUND, erro.status());
        assertEquals("NAO_ENCONTRADO", erro.codigo());
        verify(repository).marcarLida(notificacaoId, destinatarioId);
    }

    @Test
    void marcaComoLidaSomentePeloIdentificadorEUsuarioAutenticado() {
        UUID notificacaoId = UUID.randomUUID();
        UUID destinatarioId = UUID.randomUUID();
        when(repository.marcarLida(notificacaoId, destinatarioId)).thenReturn(true);

        service.marcarLida(notificacaoId, destinatarioId);

        verify(repository).marcarLida(notificacaoId, destinatarioId);
    }

    @Test
    void criaNotificacaoComReferencia() {
        UUID destinatarioId = UUID.randomUUID();
        UUID referenciaId = UUID.randomUUID();

        service.notificar(destinatarioId, "DRACMAS", "Dracmas recebidas", "+25: desafio",
                "DRACMAS", referenciaId);

        verify(repository).criar(destinatarioId, "DRACMAS", "Dracmas recebidas",
                "+25: desafio", "DRACMAS", referenciaId);
    }

    @Test
    void rejeitaReferenciaParcialAntesDeGravar() {
        assertThrows(IllegalArgumentException.class,
                () -> service.notificar(UUID.randomUUID(), "DRACMAS", "Título", "Mensagem",
                        "DRACMAS", null));

        verify(repository, org.mockito.Mockito.never()).criar(
                org.mockito.ArgumentMatchers.any(), eq("DRACMAS"), eq("Título"),
                eq("Mensagem"), eq("DRACMAS"), org.mockito.ArgumentMatchers.any());
    }
}
