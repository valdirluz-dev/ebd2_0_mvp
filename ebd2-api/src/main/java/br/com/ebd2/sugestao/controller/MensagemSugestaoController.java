package br.com.ebd2.sugestao.controller;

import java.util.UUID;

import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.dto.MensagemSugestaoRequest;
import br.com.ebd2.sugestao.dto.MensagemSugestaoResponse;
import br.com.ebd2.sugestao.dto.MensagensSugestaoLoteRequest;
import br.com.ebd2.sugestao.dto.MensagensSugestaoLoteResponse;
import br.com.ebd2.sugestao.service.MensagemSugestaoService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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

@Validated
@RestController
@RequestMapping("/api/v1/mensagens-sugestao")
public class MensagemSugestaoController {

    private final MensagemSugestaoService service;

    public MensagemSugestaoController(MensagemSugestaoService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Lista mensagens de sugestão")
    public PaginaResponse<MensagemSugestaoResponse> listar(
            @RequestParam(required = false) CasoSugestao caso,
            @RequestParam(required = false) CriterioGrupo criterioGrupo,
            @RequestParam(required = false) Boolean ativa,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listar(caso, criterioGrupo, ativa, page, size);
    }

    @PostMapping
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Cadastra uma mensagem de sugestão")
    public ResponseEntity<MensagemSugestaoResponse> criar(
            @Valid @RequestBody MensagemSugestaoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Atualiza uma mensagem de sugestão")
    public MensagemSugestaoResponse atualizar(@PathVariable UUID id,
            @Valid @RequestBody MensagemSugestaoRequest request) {
        return service.atualizar(id, request);
    }

    @PostMapping("/lote")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Cadastra mensagens de sugestão em lote")
    public MensagensSugestaoLoteResponse criarLote(
            @Valid @RequestBody MensagensSugestaoLoteRequest request) {
        return new MensagensSugestaoLoteResponse(service.criarLote(request.mensagens()));
    }
}
