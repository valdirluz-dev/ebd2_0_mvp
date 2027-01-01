package br.com.ebd2.loja.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.loja.dto.AtualizarProdutoRequest;
import br.com.ebd2.loja.dto.CriarProdutoRequest;
import br.com.ebd2.loja.dto.ProdutoResponse;
import br.com.ebd2.loja.repository.ProdutoRepository;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class ProdutoServiceTest {

    private final ProdutoRepository repository = Mockito.mock(ProdutoRepository.class);
    private final ImagemService imagens = Mockito.mock(ImagemService.class);
    private final ProdutoService service = new ProdutoService(repository, imagens);

    @Test
    void produtoDigitalExigeImagemHttps() {
        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.criar(new CriarProdutoRequest("Background", null, "DIGITAL", 0, null)));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        assertEquals("VALIDACAO", erro.codigo());
        verify(repository, never()).criar(Mockito.anyString(), Mockito.any(), Mockito.anyString(),
                Mockito.any(), Mockito.any());
    }

    @Test
    void atualizarMantemTipoDoProdutoExistente() {
        UUID id = UUID.randomUUID();
        ProdutoResponse existente = new ProdutoResponse(id, "Caderno", null, "FISICO",
                10, "COM_PRECO", null, true, null);
        ProdutoResponse atualizado = new ProdutoResponse(id, "Novo caderno", null, "FISICO",
                12, "COM_PRECO", null, false, null);
        when(repository.buscar(id)).thenReturn(Optional.of(existente), Optional.of(atualizado));

        ProdutoResponse resposta = service.atualizar(id,
                new AtualizarProdutoRequest("Novo caderno", null, 12, null, null, false));

        assertEquals("FISICO", resposta.tipo());
        verify(repository).atualizar(id, "Novo caderno", null, 12, null, false);
    }

    @Test
    void produtoTemaPodeManterPreviewServidoPelaApi() {
        UUID id = UUID.randomUUID();
        String preview = "/themes/promessa_estrelas/preview.jpg";
        ProdutoResponse existente = new ProdutoResponse(id, "Promessa das Estrelas", null,
                "DIGITAL", 10, "COM_PRECO", preview, true, null);
        ProdutoResponse atualizado = new ProdutoResponse(id, "Promessa das Estrelas", null,
                "DIGITAL", 10, "COM_PRECO", preview, true, null);
        when(repository.buscar(id)).thenReturn(Optional.of(existente), Optional.of(atualizado));
        when(repository.manifestoSlugUiKit(id)).thenReturn(Optional.of("promessa_estrelas"));

        service.atualizar(id,
                new AtualizarProdutoRequest("Promessa das Estrelas", null, 10, preview, null, true));

        verify(imagens, never()).validarUrlImagem(preview);
        verify(repository).atualizar(id, "Promessa das Estrelas", null, 10, preview, true);
    }

    @Test
    void tipoInformadoNoPutFalhaNaValidacaoDoDto() {
        var validator = Validation.buildDefaultValidatorFactory().getValidator();
        AtualizarProdutoRequest request = new AtualizarProdutoRequest(
                "Caderno", null, 10, null, "DIGITAL", true);

        assertEquals(1, validator.validate(request).size());
    }
}
