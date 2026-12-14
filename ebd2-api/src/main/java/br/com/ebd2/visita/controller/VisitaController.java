package br.com.ebd2.visita.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.usuario.dto.CriarAlunoRequest;
import br.com.ebd2.usuario.dto.PaginaResponse;
import br.com.ebd2.visita.dto.AjusteDracmasRequest;
import br.com.ebd2.visita.dto.AtualizarVisitanteRequest;
import br.com.ebd2.visita.dto.DracmaResponse;
import br.com.ebd2.visita.dto.ExtratoDracmaResponse;
import br.com.ebd2.visita.dto.LancarDracmasRequest;
import br.com.ebd2.visita.dto.RegistrarVisitaRequest;
import br.com.ebd2.visita.dto.SaldoInicialRequest;
import br.com.ebd2.visita.dto.SaldoResponse;
import br.com.ebd2.visita.dto.VisitaResponse;
import br.com.ebd2.visita.dto.VisitanteDecisaoResponse;
import br.com.ebd2.visita.dto.VisitanteResponse;
import br.com.ebd2.visita.service.VisitaService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1")
public class VisitaController {

    private final VisitaService service;

    public VisitaController(VisitaService service) {
        this.service = service;
    }

    @GetMapping("/visitantes")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PaginaResponse<VisitanteResponse> listarVisitantes(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listarVisitantes(page, size);
    }

    @PostMapping("/visitas")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<VisitaResponse> registrarVisita(
            @Valid @RequestBody RegistrarVisitaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.registrarVisita(request));
    }

    @PatchMapping("/visitantes/{visitanteId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> atualizarVisitante(@PathVariable UUID visitanteId,
            @Valid @RequestBody AtualizarVisitanteRequest request) {
        service.atualizarVisitante(visitanteId, request.convertido());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/visitantes/decisoes")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public List<VisitanteDecisaoResponse> listarDecisoesPendentes() {
        return service.listarDecisoesPendentes();
    }

    @PostMapping("/visitantes/decisoes/{decisaoId}/aprovar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> aprovarVisitante(@PathVariable UUID decisaoId,
            @Valid @RequestBody CriarAlunoRequest request) {
        service.aprovarVisitante(decisaoId, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/visitantes/decisoes/{decisaoId}/manter")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> manterVisitante(@PathVariable UUID decisaoId) {
        service.manterVisitante(decisaoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/alunos/{alunoId}/saldo")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id == #root.args[0]")
    @SecurityRequirement(name = "bearerAuth")
    public SaldoResponse buscarSaldo(@PathVariable UUID alunoId) {
        return service.buscarSaldo(alunoId);
    }

    @GetMapping("/alunos/{alunoId}/extrato")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id == #root.args[0]")
    @SecurityRequirement(name = "bearerAuth")
    public PaginaResponse<ExtratoDracmaResponse> listarExtrato(
            @PathVariable UUID alunoId,
            @RequestParam(required = false) UUID periodoId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listarExtrato(alunoId, periodoId, page, size);
    }

    @PostMapping("/alunos/{alunoId}/dracmas")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> lancarDracmas(@PathVariable UUID alunoId,
            @Valid @RequestBody LancarDracmasRequest request) {
        service.lancarDracmas(alunoId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/alunos/{alunoId}/dracmas/extras-restantes")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public DracmaResponse extrasRestantes(@PathVariable UUID alunoId) {
        return service.extrasRestantes(alunoId);
    }

    @PostMapping("/alunos/{alunoId}/saldo-inicial")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> lancarSaldoInicial(@PathVariable UUID alunoId,
            @Valid @RequestBody SaldoInicialRequest request) {
        service.lancarSaldoInicial(alunoId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/alunos/{alunoId}/ajustes")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> ajustarSaldo(@PathVariable UUID alunoId,
            @Valid @RequestBody AjusteDracmasRequest request) {
        service.ajustarSaldo(alunoId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/alunos/{alunoId}/remocoes")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> removerDracmas(@PathVariable UUID alunoId,
            @Valid @RequestBody AjusteDracmasRequest request) {
        service.removerDracmas(alunoId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}
