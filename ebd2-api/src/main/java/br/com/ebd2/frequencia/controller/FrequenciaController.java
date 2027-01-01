package br.com.ebd2.frequencia.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.frequencia.dto.AtualizarFrequenciasRequest;
import br.com.ebd2.frequencia.dto.AtualizarCriterioRequest;
import br.com.ebd2.frequencia.dto.CriterioResponse;
import br.com.ebd2.frequencia.dto.CriteriosAnterioresResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAulaResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAlunoResponse;
import br.com.ebd2.frequencia.dto.LancarCriteriosRequest;
import br.com.ebd2.frequencia.service.FrequenciaService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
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
@RequestMapping("/api/v1")
public class FrequenciaController {

    private final FrequenciaService service;

    public FrequenciaController(FrequenciaService service) {
        this.service = service;
    }

    @GetMapping("/aulas/{aulaId}/frequencias")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public List<FrequenciaAulaResponse> listarFrequencias(@PathVariable UUID aulaId) {
        return service.listarFrequencias(aulaId);
    }

    @PutMapping("/aulas/{aulaId}/frequencias")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> atualizarFrequencias(@PathVariable UUID aulaId,
            @Valid @RequestBody AtualizarFrequenciasRequest request) {
        service.atualizarFrequencias(aulaId, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/alunos/{alunoId}/frequencias")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id() == #p0")
    @SecurityRequirement(name = "bearerAuth")
    public List<FrequenciaAlunoResponse> listarHistorico(@PathVariable UUID alunoId,
            @RequestParam(required = false) UUID periodoId,
            @RequestParam(required = false) String situacao) {
        return service.listarHistorico(alunoId, periodoId, situacao);
    }

    @GetMapping("/criterios")
    @PreAuthorize("isAuthenticated() and (!#incluirInativos or hasRole('PROFESSOR'))")
    @SecurityRequirement(name = "bearerAuth")
    public List<CriterioResponse> listarCriterios(
            @RequestParam(defaultValue = "false") boolean incluirInativos) {
        return service.listarCriterios(incluirInativos);
    }

    @PutMapping("/criterios/{id}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public CriterioResponse atualizarCriterio(@PathVariable UUID id,
            @Valid @RequestBody AtualizarCriterioRequest request) {
        return service.atualizarCriterio(id, request);
    }

    @PostMapping("/aulas/{aulaId}/criterios")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> lancarCriterios(@PathVariable UUID aulaId,
            @Valid @RequestBody LancarCriteriosRequest request) {
        service.lancarCriterios(aulaId, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/aulas/{aulaId}/criterios/anterior")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public List<CriteriosAnterioresResponse> listarCriteriosAulaAnterior(@PathVariable UUID aulaId) {
        return service.listarCriteriosAulaAnterior(aulaId);
    }
}
