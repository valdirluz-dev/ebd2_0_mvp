package br.com.ebd2.badge.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.badge.dto.AtualizarBadgeRequest;
import br.com.ebd2.badge.dto.BadgeAlunoResponse;
import br.com.ebd2.badge.dto.BadgeCatalogoResponse;
import br.com.ebd2.badge.dto.ConcederBadgeRequest;
import br.com.ebd2.badge.dto.CriarBadgeRequest;
import br.com.ebd2.badge.service.BadgeService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class BadgeController {

    private final BadgeService service;

    public BadgeController(BadgeService service) {
        this.service = service;
    }

    @GetMapping("/badges")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public List<BadgeCatalogoResponse> listar() {
        return service.listarCatalogo();
    }

    @PostMapping("/badges")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<BadgeCatalogoResponse> criar(@Valid @RequestBody CriarBadgeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/badges/{id}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public BadgeCatalogoResponse atualizar(@PathVariable UUID id,
            @Valid @RequestBody AtualizarBadgeRequest request) {
        return service.atualizar(id, request);
    }

    @GetMapping("/alunos/{alunoId}/badges")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public List<BadgeAlunoResponse> listarDoAluno(@PathVariable String alunoId) {
        return service.listarDoAluno(alunoId);
    }

    @PostMapping("/alunos/{alunoId}/badges")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> conceder(@PathVariable String alunoId,
            @Valid @RequestBody ConcederBadgeRequest request) {
        service.conceder(alunoId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/alunos/{alunoId}/badges/{badgeId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> remover(@PathVariable String alunoId,
            @PathVariable UUID badgeId) {
        service.remover(alunoId, badgeId);
        return ResponseEntity.noContent().build();
    }
}
