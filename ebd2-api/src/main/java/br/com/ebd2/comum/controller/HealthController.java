package br.com.ebd2.comum.controller;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.persistence.PersistenceException;

@RestController
public class HealthController {

    private final DatabaseReadinessRepository readinessRepository;

    public HealthController(DatabaseReadinessRepository readinessRepository) {
        this.readinessRepository = readinessRepository;
    }

    @GetMapping("/health")
    public HealthResponse health() {
        return new HealthResponse("UP");
    }

    @GetMapping("/health/ready")
    public ResponseEntity<HealthResponse> readiness() {
        try {
            readinessRepository.verificarConexao();
            return ResponseEntity.ok(new HealthResponse("UP"));
        } catch (DataAccessException | PersistenceException exception) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(new HealthResponse("DOWN"));
        }
    }

    public record HealthResponse(String status) {
    }
}
