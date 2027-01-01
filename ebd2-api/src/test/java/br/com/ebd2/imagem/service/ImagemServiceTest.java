package br.com.ebd2.imagem.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagem;
import br.com.ebd2.imagem.repository.ImagemRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

class ImagemServiceTest {

    private final ArmazenamentoImagem armazenamento = mock(ArmazenamentoImagem.class);
    private final ImagemService service = new ImagemService(
            armazenamento, mock(ImagemRepository.class), "https://api.exemplo.org");

    @Test
    void imagemAcimaDoLimiteERecusadaAntesDeSalvar() {
        byte[] bytes = new byte[5 * 1024 * 1024 + 1];
        MockMultipartFile arquivo = new MockMultipartFile("arquivo", "foto.png", "image/png", bytes);

        ErroApiException exception = assertThrows(ErroApiException.class,
                () -> service.salvar(arquivo, UUID.randomUUID()));

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, exception.status());
        assertEquals("IMAGEM_GRANDE_DEMAIS", exception.codigo());
        verifyNoInteractions(armazenamento);
    }

    @Test
    void conteudoQueNaoCorrespondeAImagemERecusadoIndependenteDoNomeOuMimeDeclarado() {
        MockMultipartFile arquivo = new MockMultipartFile(
                "arquivo", "foto.jpg", "image/jpeg", "conteudo executavel".getBytes());

        ErroApiException exception = assertThrows(ErroApiException.class,
                () -> service.salvar(arquivo, UUID.randomUUID()));

        assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, exception.status());
        assertEquals("IMAGEM_INVALIDA", exception.codigo());
        verifyNoInteractions(armazenamento);
    }

    @Test
    void liberaSomenteImagemInternaSemReferencias() {
        String url = "https://api.exemplo.org/api/v1/imagens/"
                + "e8c1f3a5-6d7b-4a2c-9f10-123456789abc";
        UUID id = UUID.fromString(url.substring(url.lastIndexOf('/') + 1));
        ImagemRepository imagens = mock(ImagemRepository.class);
        ImagemService service = new ImagemService(armazenamento, imagens, "https://api.exemplo.org");
        when(imagens.urlEmUso(url)).thenReturn(false);

        service.liberar(url);

        org.mockito.Mockito.verify(armazenamento).excluir(id);
    }

    @Test
    void naoLiberaImagemCompartilhadaNemUrlExterna() {
        String url = "https://api.exemplo.org/api/v1/imagens/"
                + "e8c1f3a5-6d7b-4a2c-9f10-123456789abc";
        ImagemRepository imagens = mock(ImagemRepository.class);
        ImagemService service = new ImagemService(armazenamento, imagens, "https://api.exemplo.org");
        when(imagens.urlEmUso(url)).thenReturn(true);

        service.liberar(url);
        service.liberar("https://cdn.exemplo.org/foto.png");

        verifyNoInteractions(armazenamento);
    }

    @Test
    void validaHttpsExternoEExigeQueUrlInternaExista() {
        String url = "https://api.exemplo.org/api/v1/imagens/"
                + "e8c1f3a5-6d7b-4a2c-9f10-123456789abc";
        UUID id = UUID.fromString(url.substring(url.lastIndexOf('/') + 1));
        ImagemRepository imagens = mock(ImagemRepository.class);
        ImagemService service = new ImagemService(armazenamento, imagens, "https://api.exemplo.org");
        when(armazenamento.existe(id)).thenReturn(true);

        service.validarUrlImagem("https://cdn.exemplo.org/foto.png");
        service.validarUrlImagem(url);

        org.mockito.Mockito.verify(armazenamento).existe(id);
    }

    @Test
    void rejeitaUrlHttpExternaEUrlInternaSemImagem() {
        String url = "https://api.exemplo.org/api/v1/imagens/"
                + "e8c1f3a5-6d7b-4a2c-9f10-123456789abc";
        UUID id = UUID.fromString(url.substring(url.lastIndexOf('/') + 1));
        ImagemRepository imagens = mock(ImagemRepository.class);
        ImagemService service = new ImagemService(armazenamento, imagens, "https://api.exemplo.org");
        when(armazenamento.existe(id)).thenReturn(false);

        assertEquals("VALIDACAO", assertThrows(ErroApiException.class,
                () -> service.validarUrlImagem("http://cdn.exemplo.org/foto.png")).codigo());
        assertEquals("VALIDACAO", assertThrows(ErroApiException.class,
                () -> service.validarUrlImagem(url)).codigo());
    }
}
