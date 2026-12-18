package br.com.ebd2.material.controller;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.dto.DadosMaterialRequest;
import br.com.ebd2.material.dto.MaterialResponse;
import br.com.ebd2.material.service.MaterialService;
import br.com.ebd2.material.service.MaterialService.ConteudoMaterial;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/materiais")
public class MateriaisController {

    private final MaterialService service;

    public MateriaisController(MaterialService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("permitAll()")
    public List<MaterialResponse> listar() {
        return service.listar();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PROFESSOR')")
    public ResponseEntity<MaterialResponse> criar(
            @Valid @RequestPart("dados") DadosMaterialRequest dados,
            @RequestPart(value = "arquivo", required = false) MultipartFile arquivo) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(dados, arquivo));
    }

    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PROFESSOR')")
    public MaterialResponse atualizar(
            @PathVariable UUID id,
            @Valid @RequestPart("dados") DadosMaterialRequest dados,
            @RequestPart(value = "arquivo", required = false) MultipartFile arquivo) {
        return service.atualizar(id, dados, arquivo);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('PROFESSOR')")
    public ResponseEntity<Void> excluir(@PathVariable UUID id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/conteudo")
    @PreAuthorize("hasAnyRole('ALUNO', 'PROFESSOR')")
    public ResponseEntity<byte[]> conteudo(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean download,
            HttpServletRequest request) {
        ConteudoMaterial conteudo = service.conteudo(id, request.getHeader(HttpHeaders.IF_NONE_MATCH));
        HttpHeaders headers = cabecalhosConteudo(conteudo, download);
        if (conteudo.naoModificado()) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED).headers(headers).build();
        }
        return ResponseEntity.ok().headers(headers).body(conteudo.bytes());
    }

    @PostMapping("/reconciliar")
    @PreAuthorize("hasRole('PROFESSOR')")
    public RemocaoOrfaosResponse reconciliar() {
        return new RemocaoOrfaosResponse(service.reconciliar());
    }

    private HttpHeaders cabecalhosConteudo(ConteudoMaterial conteudo, boolean download) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(conteudo.material().tipoConteudo() == TipoConteudo.PDF
                ? MediaType.APPLICATION_PDF
                : MediaType.parseMediaType("text/html;charset=UTF-8"));
        headers.setContentDisposition((download
                ? ContentDisposition.attachment()
                : ContentDisposition.inline())
                .filename(conteudo.material().nomeArquivo(), StandardCharsets.UTF_8)
                .build());
        headers.setETag("\"" + conteudo.sha256() + "\"");
        headers.setCacheControl("private, no-cache");
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("Content-Security-Policy",
                "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data: https:");
        return headers;
    }

    public record RemocaoOrfaosResponse(int removidos) {
    }
}
