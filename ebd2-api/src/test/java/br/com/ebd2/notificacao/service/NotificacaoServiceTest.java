package br.com.ebd2.notificacao.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.domain.Notificacao;
import br.com.ebd2.notificacao.dto.EnviarMensagemRequest;
import br.com.ebd2.notificacao.repository.NotificacaoRepository;
import br.com.ebd2.usuario.service.UsuarioService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class NotificacaoServiceTest {

    private final NotificacaoRepository repository = Mockito.mock(NotificacaoRepository.class);
    private final UsuarioService usuarios = Mockito.mock(UsuarioService.class);
    private final NotificacaoService service = new NotificacaoService(repository, usuarios);

    @Test
    void enviaMensagemDiretaParaAlunoExistente() {
        UUID alunoId = UUID.randomUUID();
        when(usuarios.existeAluno(alunoId)).thenReturn(true);

        service.enviarMensagem(new EnviarMensagemRequest(alunoId, null, "Olá!"));

        verificarNotificacao(alunoId, "MENSAGEM", "Mensagem do professor", "Olá!", null, null);
    }

    @Test
    void enviaAvisoSomenteParaAlunosAtivos() {
        UUID ativo = UUID.randomUUID();
        when(usuarios.listarIdsAlunosAtivos()).thenReturn(java.util.List.of(ativo));

        service.enviarMensagem(new EnviarMensagemRequest(null, true, "Aviso"));

        verificarNotificacao(ativo, "MENSAGEM", "Aviso para a turma", "Aviso", null, null);
    }

    @Test
    void rejeitaDestinatarioInvalidoEConteudoForaDosLimites() {
        UUID inexistente = UUID.randomUUID();
        when(usuarios.existeAluno(inexistente)).thenReturn(false);

        ErroApiException alunoAusente = assertThrows(ErroApiException.class,
                () -> service.enviarMensagem(new EnviarMensagemRequest(inexistente, null, "Olá")));
        assertEquals(HttpStatus.NOT_FOUND, alunoAusente.status());
        assertEquals("NAO_ENCONTRADO", alunoAusente.codigo());

        for (EnviarMensagemRequest request : java.util.List.of(
                new EnviarMensagemRequest(null, null, "Olá"),
                new EnviarMensagemRequest(inexistente, true, "Olá"),
                new EnviarMensagemRequest(null, true, ""),
                new EnviarMensagemRequest(null, true, "x".repeat(501)))) {
            ErroApiException erro = assertThrows(ErroApiException.class,
                    () -> service.enviarMensagem(request));
            assertEquals(HttpStatus.BAD_REQUEST, erro.status());
            assertEquals("VALIDACAO", erro.codigo());
        }
        verify(repository, Mockito.never()).save(Mockito.any());
    }

    @Test
    void naoRevelaNotificacaoDeOutroDestinatario() {
        UUID notificacaoId = UUID.randomUUID();
        UUID destinatarioId = UUID.randomUUID();
        when(repository.marcarLida(notificacaoId, destinatarioId)).thenReturn(0);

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
        when(repository.marcarLida(notificacaoId, destinatarioId)).thenReturn(1);

        service.marcarLida(notificacaoId, destinatarioId);

        verify(repository).marcarLida(notificacaoId, destinatarioId);
    }

    @Test
    void criaNotificacaoComReferencia() {
        UUID destinatarioId = UUID.randomUUID();
        UUID referenciaId = UUID.randomUUID();

        service.notificar(destinatarioId, "DRACMAS", "Dracmas recebidas", "+25: desafio",
                "DRACMAS", referenciaId);

        verificarNotificacao(destinatarioId, "DRACMAS", "Dracmas recebidas",
                "+25: desafio", "DRACMAS", referenciaId);
    }

    @Test
    void rejeitaReferenciaParcialAntesDeGravar() {
        assertThrows(IllegalArgumentException.class,
                () -> service.notificar(UUID.randomUUID(), "DRACMAS", "Título", "Mensagem",
                        "DRACMAS", null));

        verify(repository, Mockito.never()).save(Mockito.any());
    }

    private void verificarNotificacao(UUID destinatarioId, String tipo, String titulo,
            String mensagem, String referenciaTipo, UUID referenciaId) {
        var captor = org.mockito.ArgumentCaptor.forClass(Notificacao.class);
        verify(repository).save(captor.capture());
        Notificacao notificacao = captor.getValue();
        assertEquals(destinatarioId, notificacao.getDestinatarioId());
        assertEquals(tipo, notificacao.getTipo());
        assertEquals(titulo, notificacao.getTitulo());
        assertEquals(mensagem, notificacao.getMensagem());
        assertEquals(referenciaTipo, notificacao.getReferenciaTipo());
        assertEquals(referenciaId, notificacao.getReferenciaId());
    }
}
