package br.com.ebd2.imagem.controller;

import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagem.ImagemArmazenada;
import br.com.ebd2.imagem.service.ImagemService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/imagens")
public class ImagemController {

    private final ImagemService service;

    public ImagemController(ImagemService service) {
        this.service = service;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PROFESSOR')")
    public ResponseEntity<ImagemResponse> salvar(
            @RequestParam(value = "arquivo", required = false) MultipartFile arquivo,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UsuarioPrincipal usuario) {
        MultipartFile selecionado = selecionarArquivo(arquivo, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ImagemResponse(service.salvar(selecionado, usuario.id())));
    }

    @GetMapping("/{id}")
    @PreAuthorize("permitAll()")
    public ResponseEntity<byte[]> ler(@PathVariable UUID id) {
        ImagemArmazenada imagem = service.ler(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(imagem.contentType()))
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(31536000, java.util.concurrent.TimeUnit.SECONDS)
                        .cachePublic().immutable())
                .body(imagem.conteudo());
    }

    private MultipartFile selecionarArquivo(MultipartFile arquivo, MultipartFile file) {
        boolean arquivoEnviado = arquivo != null && !arquivo.isEmpty();
        boolean fileEnviado = file != null && !file.isEmpty();
        if (arquivoEnviado && fileEnviado) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Envie somente um arquivo");
        }
        MultipartFile selecionado = arquivoEnviado ? arquivo : file;
        if (selecionado == null || selecionado.isEmpty()) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "O campo arquivo é obrigatório");
        }
        return selecionado;
    }

    public record ImagemResponse(String url) {
    }
}
