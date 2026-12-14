package br.com.ebd2.calendario.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.calendario.dto.AulaResponse;
import br.com.ebd2.calendario.dto.AtualizarUltimaRequest;
import br.com.ebd2.calendario.dto.AtualizarPeriodoRequest;
import br.com.ebd2.calendario.dto.CalendarioResponse;
import br.com.ebd2.calendario.dto.CriarAulaRequest;
import br.com.ebd2.calendario.dto.EventoRequest;
import br.com.ebd2.calendario.dto.EventoResponse;
import br.com.ebd2.calendario.dto.GerarAulasRequest;
import br.com.ebd2.calendario.dto.PeriodoRequest;
import br.com.ebd2.calendario.dto.PeriodoResponse;
import br.com.ebd2.calendario.dto.RealocarAulaRequest;
import br.com.ebd2.calendario.dto.SemestreResponse;
import br.com.ebd2.calendario.service.CalendarioService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1")
public class CalendarioController {

    private final CalendarioService service;

    public CalendarioController(CalendarioService service) {
        this.service = service;
    }

    @GetMapping("/calendario")
    public CalendarioResponse calendario(@RequestParam String mes) {
        return service.calendario(mes);
    }

    @PostMapping("/aulas")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<AulaResponse> criarAula(@Valid @RequestBody CriarAulaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criarAula(request));
    }

    @PostMapping("/aulas/gerar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public java.util.Map<String, Integer> gerarAulas(@Valid @RequestBody GerarAulasRequest request) {
        return java.util.Map.of("criadas", service.gerarAulas(request));
    }

    @GetMapping("/aulas")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public List<AulaResponse> listarAulas(
            @RequestParam(required = false) LocalDate de,
            @RequestParam(required = false) LocalDate ate,
            @RequestParam(required = false) String tipo) {
        return service.listarAulas(de, ate, tipo);
    }

    @GetMapping("/aulas/{aulaId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public AulaResponse buscarAula(@PathVariable UUID aulaId) {
        return service.buscarAula(aulaId);
    }

    @PostMapping("/aulas/{aulaId}/cancelar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> cancelarAula(@PathVariable UUID aulaId) {
        service.cancelarAula(aulaId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/aulas/{aulaId}/realocar")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public AulaResponse realocarAula(@PathVariable UUID aulaId,
            @Valid @RequestBody RealocarAulaRequest request) {
        return service.realocarAula(aulaId, request);
    }

    @PatchMapping("/aulas/{aulaId}/ultima-do-trimestre")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public AulaResponse atualizarUltima(@PathVariable UUID aulaId,
            @Valid @RequestBody AtualizarUltimaRequest request) {
        return service.atualizarUltima(aulaId, request);
    }

    @DeleteMapping("/aulas/{aulaId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> removerAula(@PathVariable UUID aulaId) {
        service.removerAula(aulaId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/eventos")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<EventoResponse> criarEvento(@Valid @RequestBody EventoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criarEvento(request));
    }

    @PutMapping("/eventos/{eventoId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public EventoResponse atualizarEvento(@PathVariable UUID eventoId,
            @Valid @RequestBody EventoRequest request) {
        return service.atualizarEvento(eventoId, request);
    }

    @DeleteMapping("/eventos/{eventoId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> removerEvento(@PathVariable UUID eventoId) {
        service.removerEvento(eventoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/periodos")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public List<PeriodoResponse> listarPeriodos() {
        return service.listarPeriodos();
    }

    @PostMapping("/periodos")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PeriodoResponse> criarPeriodo(@Valid @RequestBody PeriodoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criarPeriodo(request));
    }

    @PutMapping("/periodos/{periodoId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PeriodoResponse atualizarPeriodo(@PathVariable UUID periodoId,
            @Valid @RequestBody AtualizarPeriodoRequest request) {
        return service.atualizarPeriodo(periodoId, request);
    }

    @GetMapping("/semestres")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public List<SemestreResponse> listarSemestres() {
        return service.listarSemestres();
    }
}
