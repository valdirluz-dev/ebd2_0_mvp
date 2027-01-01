package br.com.ebd2.temas.controller;

import java.util.List;

import br.com.ebd2.temas.dto.TemaAtivoRequest;
import br.com.ebd2.temas.dto.TemaAtivoResponse;
import br.com.ebd2.temas.dto.TemaInventarioResponse;
import br.com.ebd2.temas.service.TemaUiKitService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/alunos")
@PreAuthorize("hasRole('ALUNO')")
@SecurityRequirement(name = "bearerAuth")
public class TemaAlunoController {

    private final TemaUiKitService service;

    public TemaAlunoController(TemaUiKitService service) {
        this.service = service;
    }

    @GetMapping("/meus-temas")
    public List<TemaInventarioResponse> meusTemas() {
        return service.meusTemas();
    }

    @GetMapping("/tema-ativo")
    public TemaAtivoResponse temaAtivo() {
        return service.temaAtivo();
    }

    @PutMapping("/tema-ativo")
    public TemaAtivoResponse ativar(@Valid @RequestBody TemaAtivoRequest request) {
        return service.ativar(request.temaId());
    }

    @DeleteMapping("/tema-ativo")
    public ResponseEntity<Void> desativar() {
        service.desativar();
        return ResponseEntity.noContent().build();
    }
}
