package br.com.ebd2.ranking.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.ranking.dto.DesempenhoResponse;
import br.com.ebd2.ranking.dto.EncerrarPeriodoResponse;
import br.com.ebd2.ranking.dto.RankingResponse;
import br.com.ebd2.ranking.dto.ResultadoTrimestralResponse;
import br.com.ebd2.ranking.service.RankingService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1")
public class RankingController {

    private final RankingService service;

    public RankingController(RankingService service) {
        this.service = service;
    }

    @GetMapping("/rankings/dracmas")
    @PreAuthorize("permitAll()")
    public RankingResponse rankingDracmas(
            @RequestParam(defaultValue = "GERAL") String escopo) {
        return service.rankingDracmas(escopo);
    }

    @GetMapping("/rankings/desempenho")
    @PreAuthorize("permitAll()")
    public RankingResponse rankingDesempenho(
            @RequestParam(defaultValue = "TRIMESTRE_ATUAL") String escopo) {
        return service.rankingDesempenho(escopo);
    }

    @GetMapping("/alunos/{alunoId}/desempenho")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id() == #p0")
    @SecurityRequirement(name = "bearerAuth")
    public DesempenhoResponse desempenho(
            @PathVariable UUID alunoId,
            @RequestParam(defaultValue = "TRIMESTRE_ATUAL") String escopo) {
        return service.desempenho(alunoId, escopo);
    }

    @PostMapping("/periodos/{periodoId}/encerrar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<EncerrarPeriodoResponse> encerrarPeriodo(@PathVariable UUID periodoId) {
        return ResponseEntity.ok(service.encerrarPeriodo(periodoId));
    }

    @PostMapping("/periodos/{periodoId}/reabrir")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> reabrirPeriodo(@PathVariable UUID periodoId) {
        service.reabrirPeriodo(periodoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/periodos/{periodoId}/resultado")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public List<ResultadoTrimestralResponse> resultado(@PathVariable UUID periodoId) {
        return service.resultado(periodoId);
    }
}
