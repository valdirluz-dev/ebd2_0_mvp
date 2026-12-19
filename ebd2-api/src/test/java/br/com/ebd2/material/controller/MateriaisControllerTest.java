package br.com.ebd2.material.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.dto.MaterialResponse;
import br.com.ebd2.material.service.MaterialService;
import br.com.ebd2.material.service.MaterialService.ConteudoMaterial;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;

class MateriaisControllerTest {

    @Test
    void contentResponseHasSafeCacheHeadersAndUtf8Filename() {
        UUID materialId = UUID.randomUUID();
        MaterialService service = mock(MaterialService.class);
        MaterialResponse material = new MaterialResponse(
                materialId, "Página", null, CategoriaMaterial.EBOOK, TipoConteudo.PAGINA,
                null, "aula página.html", null, 0, true, 10L);
        when(service.conteudo(materialId, null))
                .thenReturn(new ConteudoMaterial(material, "ab12", "<html/>".getBytes(), false));
        MateriaisController controller = new MateriaisController(service);

        var response = controller.conteudo(materialId, false, new MockHttpServletRequest());

        assertEquals("private, no-cache", response.getHeaders().getCacheControl());
        assertEquals("\"ab12\"", response.getHeaders().getETag());
        assertEquals("nosniff", response.getHeaders().getFirst("X-Content-Type-Options"));
        assertEquals("sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: https:",
                response.getHeaders().getFirst("Content-Security-Policy"));
        String contentDisposition = response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION);
        assertTrue(contentDisposition.startsWith("inline;"));
        assertTrue(contentDisposition.contains("filename*=UTF-8''"));
        assertEquals(7L, response.getHeaders().getContentLength());
    }

    @Test
    void downloadQuerySelectsAttachmentDisposition() {
        UUID materialId = UUID.randomUUID();
        MaterialService service = mock(MaterialService.class);
        MaterialResponse material = new MaterialResponse(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, 0, true, 5L);
        when(service.conteudo(materialId, null))
                .thenReturn(new ConteudoMaterial(material, "cd34", new byte[] {1}, false));
        MateriaisController controller = new MateriaisController(service);

        var response = controller.conteudo(materialId, true, new MockHttpServletRequest());

        assertTrue(response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION).startsWith("attachment;"));
    }

    @Test
    void contentDispositionSanitizesUntrustedFilenameAndSetsContentLength() {
        UUID materialId = UUID.randomUUID();
        MaterialService service = mock(MaterialService.class);
        MaterialResponse material = new MaterialResponse(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "../apostila\r\nX-Injected: true.pdf", null, 0, true, 5L);
        when(service.conteudo(materialId, null))
                .thenReturn(new ConteudoMaterial(material, "cd34", new byte[] {1, 2, 3}, false));

        var response = new MateriaisController(service)
                .conteudo(materialId, false, new MockHttpServletRequest());

        String contentDisposition = response.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION);
        assertFalse(contentDisposition.contains("\r"));
        assertFalse(contentDisposition.contains("\n"));
        assertEquals(3L, response.getHeaders().getContentLength());
    }

    @Test
    void unchangedContentReturnsNotModifiedWithoutBody() {
        UUID materialId = UUID.randomUUID();
        MaterialService service = mock(MaterialService.class);
        MaterialResponse material = new MaterialResponse(
                materialId, "Apostila", null, CategoriaMaterial.EBOOK, TipoConteudo.PDF,
                null, "apostila.pdf", null, 0, true, 5L);
        when(service.conteudo(materialId, null))
                .thenReturn(new ConteudoMaterial(material, "cd34", null, true));

        var response = new MateriaisController(service)
                .conteudo(materialId, false, new MockHttpServletRequest());

        assertEquals(HttpStatus.NOT_MODIFIED, response.getStatusCode());
        assertNull(response.getBody());
    }
}
