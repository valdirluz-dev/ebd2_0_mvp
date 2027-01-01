package br.com.ebd2.temas.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.temas.dto.AtualizarTemaRequest;
import br.com.ebd2.temas.dto.CriarTemaRequest;
import br.com.ebd2.temas.dto.TemaInventarioResponse;
import br.com.ebd2.temas.dto.TemaResponse;
import br.com.ebd2.temas.service.TemaUiKitService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@Validated
@RestController
@RequestMapping("/api/v1/temas")
public class TemaUiKitController {

    private final TemaUiKitService service;

    public TemaUiKitController(TemaUiKitService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("permitAll()")
    public List<TemaResponse> listar(
            @RequestParam(defaultValue = "false") boolean incluirNaoPublicados) {
        return service.listar(incluirNaoPublicados);
    }

    @GetMapping("/{id}")
    @PreAuthorize("permitAll()")
    public TemaResponse buscar(@PathVariable UUID id) {
        return service.buscar(id);
    }

    @GetMapping("/{id}/manifest")
    @PreAuthorize("permitAll()")
    public JsonNode manifesto(@PathVariable UUID id) {
        return service.buscarManifesto(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<TemaResponse> criar(@Valid @RequestBody CriarTemaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public TemaResponse atualizar(@PathVariable UUID id,
            @Valid @RequestBody AtualizarTemaRequest request) {
        return service.atualizar(id, request);
    }

    @PostMapping("/{id}/comprar")
    @PreAuthorize("hasRole('ALUNO')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<TemaInventarioResponse> comprar(@PathVariable UUID id) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.comprar(id));
    }
}
