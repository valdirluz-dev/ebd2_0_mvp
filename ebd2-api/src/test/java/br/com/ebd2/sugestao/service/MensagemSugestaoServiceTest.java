package br.com.ebd2.sugestao.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.dto.MensagemSugestaoRequest;
import br.com.ebd2.sugestao.dto.MensagemSugestaoResponse;
import br.com.ebd2.sugestao.repository.MensagemSugestaoRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class MensagemSugestaoServiceTest {

    private final MensagemSugestaoRepository repository = Mockito.mock(MensagemSugestaoRepository.class);
    private final MensagemSugestaoService service = new MensagemSugestaoService(repository);

    @Test
    void abaixoDaMediaExigeGrupo() {
        var erro = assertThrows(ErroApiException.class,
                () -> service.criar(new MensagemSugestaoRequest("Mensagem", CasoSugestao.ABAIXO_MEDIA, null, true)));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        verify(repository, never()).criar(Mockito.any());
    }

    @Test
    void acimaDaMediaNaoAceitaGrupo() {
        var erro = assertThrows(ErroApiException.class,
                () -> service.criar(new MensagemSugestaoRequest(
                        "Mensagem", CasoSugestao.ACIMA_MEDIA, CriterioGrupo.PRESENCA, true)));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        verify(repository, never()).criar(Mockito.any());
    }

    @Test
    void loteValidaTodosOsItensAntesDeInserir() {
        var valid = new MensagemSugestaoRequest(
                "Mensagem válida", CasoSugestao.ACIMA_MEDIA, null, true);
        var invalid = new MensagemSugestaoRequest(
                "Mensagem inválida", CasoSugestao.ABAIXO_MEDIA, null, true);

        assertThrows(ErroApiException.class, () -> service.criarLote(List.of(valid, invalid)));

        verify(repository, never()).criar(Mockito.any());
    }

    @Test
    void atualizacaoInexistenteRetorna404() {
        UUID id = UUID.randomUUID();
        when(repository.atualizar(id, request())).thenReturn(Optional.empty());

        var erro = assertThrows(ErroApiException.class, () -> service.atualizar(id, request()));

        assertEquals(HttpStatus.NOT_FOUND, erro.status());
    }

    @Test
    void cadastraCombinacaoValida() {
        var request = request();
        var resposta = new MensagemSugestaoResponse(
                UUID.randomUUID(), request.texto(), request.caso(), request.criterioGrupo(), request.ativa());
        when(repository.criar(request)).thenReturn(resposta);

        assertEquals(resposta, service.criar(request));
    }

    private static MensagemSugestaoRequest request() {
        return new MensagemSugestaoRequest(
                "Mensagem", CasoSugestao.ABAIXO_MEDIA, CriterioGrupo.PRESENCA, true);
    }
}
