package br.com.ebd2.material.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.ebd2.material.armazenamento.ReconciliacaoArquivosService;

@RestController
@RequestMapping("/api/v1/materiais/arquivos")
public class ArquivosMateriaisController {

    private final ReconciliacaoArquivosService reconciliacao;

    public ArquivosMateriaisController(ReconciliacaoArquivosService reconciliacao) {
        this.reconciliacao = reconciliacao;
    }

    @GetMapping("/orfaos")
    @PreAuthorize("hasRole('PROFESSOR')")
    public List<UUID> listarOrfaos() {
        return reconciliacao.listarOrfaos();
    }

    @DeleteMapping("/orfaos")
    @PreAuthorize("hasRole('PROFESSOR')")
    public RemocaoOrfaosResponse removerOrfaos() {
        return new RemocaoOrfaosResponse(reconciliacao.removerOrfaos());
    }

    public record RemocaoOrfaosResponse(int removidos) {
    }
}
