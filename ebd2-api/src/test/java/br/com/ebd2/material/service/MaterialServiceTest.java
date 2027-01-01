package br.com.ebd2.material.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.armazenamento.ArmazenamentoArquivo;
import br.com.ebd2.material.armazenamento.ReconciliacaoArquivosService;
import br.com.ebd2.material.armazenamento.ValidadorArquivoMaterial;
import br.com.ebd2.material.dto.DadosMaterialRequest;
import br.com.ebd2.material.repository.MaterialRepository;
import br.com.ebd2.material.repository.MaterialRepository.Material;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

class MaterialServiceTest {

    private MaterialRepository repository;
    private ArmazenamentoArquivo armazenamento;
    private ImagemService imagens;
    private MaterialService service;

    @BeforeEach
    void setUp() {
        repository = mock(MaterialRepository.class);
        armazenamento = mock(ArmazenamentoArquivo.class);
        imagens = mock(ImagemService.class);
        service = new MaterialService(
                repository,
                armazenamento,
                new ValidadorArquivoMaterial(),
                mock(ReconciliacaoArquivosService.class),
                imagens);
    }

    @Test
    void matchingEtagDoesNotReadFileBytes() {
        UUID materialId = UUID.randomUUID();
        UUID arquivoId = UUID.randomUUID();
        when(repository.buscar(materialId)).thenReturn(java.util.Optional.of(new Material(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, 0, true, arquivoId)));
        when(armazenamento.lerHash(arquivoId)).thenReturn("abc123");

        var conteudo = service.conteudo(materialId, "\"abc123\"");

        assertTrue(conteudo.naoModificado());
        assertNull(conteudo.bytes());
        verify(armazenamento, never()).ler(arquivoId);
        verify(armazenamento, never()).tamanhos(org.mockito.ArgumentMatchers.anyList());
    }

    @Test
    void inactiveMaterialIsNotFound() {
        UUID materialId = UUID.randomUUID();
        when(repository.buscar(materialId)).thenReturn(java.util.Optional.of(new Material(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, 0, false, UUID.randomUUID())));

        ErroApiException exception = assertThrows(ErroApiException.class,
                () -> service.conteudo(materialId, null));

        assertEquals(HttpStatus.NOT_FOUND, exception.status());
        assertEquals("NAO_ENCONTRADO", exception.codigo());
        verify(armazenamento, never()).lerHash(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void listingLoadsMaterialsAndTheirFileSizes() {
        UUID materialId = UUID.randomUUID();
        UUID arquivoId = UUID.randomUUID();
        when(repository.listarAtivos()).thenReturn(java.util.List.of(new Material(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, 0, true, arquivoId)));
        when(armazenamento.tamanhos(java.util.List.of(arquivoId)))
                .thenReturn(java.util.Map.of(arquivoId, 42L));

        var materiais = service.listar();

        assertEquals(42L, materiais.getFirst().tamanhoBytes());
        verify(repository).listarAtivos();
        verify(armazenamento).tamanhos(java.util.List.of(arquivoId));
    }

    @Test
    void creatingPdfPassesTypeToFileStorage() {
        UUID arquivoId = UUID.randomUUID();
        byte[] conteudo = "%PDF-document".getBytes();
        when(armazenamento.salvar(TipoConteudo.PDF, conteudo)).thenReturn(arquivoId);
        DadosMaterialRequest dados = new DadosMaterialRequest(
                "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, null, null);
        MockMultipartFile arquivo = new MockMultipartFile(
                "arquivo", "apostila.pdf", "application/pdf", conteudo);

        service.criar(dados, arquivo);

        verify(armazenamento).salvar(TipoConteudo.PDF, conteudo);
    }

    @Test
    void creatingPagePassesTypeToFileStorage() {
        byte[] conteudo = "<html>pagina</html>".getBytes();
        when(armazenamento.salvar(TipoConteudo.PAGINA, conteudo))
                .thenReturn(UUID.randomUUID());
        DadosMaterialRequest dados = new DadosMaterialRequest(
                "Página", null, CategoriaMaterial.EBOOK, TipoConteudo.PAGINA,
                null, "pagina.html", null, null, null);
        MockMultipartFile arquivo = new MockMultipartFile(
                "arquivo", "pagina.html", "text/html", conteudo);

        service.criar(dados, arquivo);

        verify(armazenamento).salvar(TipoConteudo.PAGINA, conteudo);
    }

    @Test
    void unchangedLegacyPreviewUrlIsNotRevalidatedOrReleased() {
        UUID materialId = UUID.randomUUID();
        String legacyPreviewUrl = "http://legacy.exemplo.org/preview.png";
        Material atual = new Material(
                materialId, "Aula em vídeo", null, CategoriaMaterial.EBOOK, TipoConteudo.LINK,
                "https://video.exemplo.org/aula", null, legacyPreviewUrl, 0, true, null);
        when(repository.buscar(materialId)).thenReturn(java.util.Optional.of(atual));
        DadosMaterialRequest dados = new DadosMaterialRequest(
                "Aula em vídeo", null, CategoriaMaterial.EBOOK, TipoConteudo.LINK,
                atual.url(), null, legacyPreviewUrl, 0, true);

        service.atualizar(materialId, dados, null);

        verify(imagens, never()).validarUrlImagem(legacyPreviewUrl);
        verify(imagens, never()).liberar(legacyPreviewUrl);
    }

    @Test
    void invalidPdfIsRejectedAsUnsupportedMediaType() {
        DadosMaterialRequest dados = new DadosMaterialRequest(
                "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, null, null);
        MockMultipartFile arquivo = new MockMultipartFile(
                "arquivo", "apostila.pdf", "application/pdf", "not a pdf".getBytes());

        ErroApiException exception = assertThrows(ErroApiException.class,
                () -> service.criar(dados, arquivo));

        assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, exception.status());
        assertEquals("ARQUIVO_INVALIDO", exception.codigo());
        verify(armazenamento, never()).salvar(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void changingFileContentTypeRequiresReplacementFile() {
        UUID materialId = UUID.randomUUID();
        UUID arquivoId = UUID.randomUUID();
        when(repository.buscar(materialId)).thenReturn(java.util.Optional.of(new Material(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, 0, true, arquivoId)));
        DadosMaterialRequest dados = new DadosMaterialRequest(
                "Página", null, CategoriaMaterial.EBOOK, TipoConteudo.PAGINA,
                null, "pagina.html", null, null, null);

        ErroApiException exception = assertThrows(ErroApiException.class,
                () -> service.atualizar(materialId, dados, null));

        assertEquals(HttpStatus.BAD_REQUEST, exception.status());
        assertEquals("VALIDACAO", exception.codigo());
        verify(repository, never()).atualizar(org.mockito.ArgumentMatchers.any());
        verify(armazenamento, never()).salvar(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void oversizedPageIsRejectedWithPayloadTooLarge() {
        ValidadorArquivoMaterial validador = new ValidadorArquivoMaterial();
        byte[] conteudo = new byte[ValidadorArquivoMaterial.LIMITE_PAGINA_BYTES + 1];

        ErroApiException exception = assertThrows(ErroApiException.class,
                () -> validador.validarPagina(conteudo));

        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, exception.status());
        assertEquals("ARQUIVO_GRANDE_DEMAIS", exception.codigo());
    }

}
