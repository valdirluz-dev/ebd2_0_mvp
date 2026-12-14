package br.com.ebd2.justificativa.controller;

import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.justificativa.dto.CriarJustificativaRequest;
import br.com.ebd2.justificativa.dto.JustificativaResponse;
import br.com.ebd2.justificativa.service.JustificativaService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1")
public class JustificativaController {

    private final JustificativaService service;

    public JustificativaController(JustificativaService service) {
        this.service = service;
    }

    @PostMapping("/frequencias/{frequenciaId}/justificativas")
    @PreAuthorize("hasRole('ALUNO')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> criar(@PathVariable UUID frequenciaId,
            @AuthenticationPrincipal UsuarioPrincipal aluno,
            @Valid @RequestBody CriarJustificativaRequest request) {
        service.criar(frequenciaId, aluno.id(), request.texto());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/justificativas")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PaginaResponse<JustificativaResponse> listar(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listar(status, page, size);
    }

    @PostMapping("/justificativas/{id}/aceitar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> aceitar(@PathVariable UUID id) {
        service.aceitar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/justificativas/{id}/rejeitar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> rejeitar(@PathVariable UUID id) {
        service.rejeitar(id);
        return ResponseEntity.noContent().build();
    }
}
