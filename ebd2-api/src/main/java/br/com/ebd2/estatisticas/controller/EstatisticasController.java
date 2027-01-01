package br.com.ebd2.estatisticas.controller;

import java.util.UUID;

import br.com.ebd2.estatisticas.dto.EstatisticasTurmaResponse;
import br.com.ebd2.estatisticas.service.EstatisticasService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class EstatisticasController {

    private final EstatisticasService service;

    public EstatisticasController(EstatisticasService service) {
        this.service = service;
    }

    @GetMapping("/estatisticas/turma")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public EstatisticasTurmaResponse turma(@RequestParam(required = false) UUID periodoId) {
        return service.turma(periodoId);
    }
}
