package br.com.ebd2.usuario.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.acesso.dto.MeResponse;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.usuario.dto.AlunoResponse;
import br.com.ebd2.usuario.dto.AtualizarAlunoRequest;
import br.com.ebd2.usuario.dto.AtualizarAtivoRequest;
import br.com.ebd2.usuario.dto.BackgroundResponse;
import br.com.ebd2.usuario.dto.CriarAlunoRequest;
import br.com.ebd2.usuario.dto.FotoUrlRequest;
import br.com.ebd2.usuario.dto.PaginaResponse;
import br.com.ebd2.usuario.dto.PatchMeRequest;
import br.com.ebd2.usuario.dto.PerfilPublicoResponse;
import br.com.ebd2.usuario.dto.SenhaTemporariaRequest;
import br.com.ebd2.usuario.service.UsuarioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
import org.springframework.web.multipart.MultipartFile;

@Validated
@RestController
@RequestMapping("/api/v1")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PatchMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Atualiza o perfil do usuário autenticado")
    public MeResponse atualizarMeuPerfil(@Valid @RequestBody PatchMeRequest request) {
        return usuarioService.atualizarMeuPerfil(request);
    }

    @PutMapping(path = "/me/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public FotoResponse atualizarMinhaFoto(
            @RequestParam("arquivo") MultipartFile arquivo,
            @AuthenticationPrincipal UsuarioPrincipal usuario) {
        return new FotoResponse(usuarioService.atualizarMinhaFoto(arquivo, usuario.id()));
    }

    @DeleteMapping("/me/foto")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> removerMinhaFoto(
            @AuthenticationPrincipal UsuarioPrincipal usuario) {
        usuarioService.removerMinhaFoto(usuario.id());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/perfis/{alunoId}")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Consulta o perfil público de um aluno")
    public PerfilPublicoResponse perfilPublico(@PathVariable UUID alunoId) {
        return usuarioService.buscarPerfilPublico(alunoId);
    }

    @GetMapping("/alunos/{alunoId}/backgrounds")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id() == #p0")
    @SecurityRequirement(name = "bearerAuth")
    public List<BackgroundResponse> listarBackgrounds(@PathVariable UUID alunoId) {
        return usuarioService.listarBackgrounds(alunoId);
    }

    @PostMapping("/alunos")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Cadastra um aluno")
    public ResponseEntity<AlunoResponse> criarAluno(@Valid @RequestBody CriarAlunoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.criarAluno(request));
    }

    @GetMapping("/alunos")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Lista alunos de forma paginada")
    public PaginaResponse<AlunoResponse> listarAlunos(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean ativo,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return usuarioService.listarAlunos(q, ativo, page, size);
    }

    @PutMapping(path = "/alunos/{alunoId}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public FotoResponse enviarFotoAluno(
            @PathVariable UUID alunoId,
            @RequestParam("arquivo") MultipartFile arquivo) {
        return new FotoResponse(usuarioService.enviarFotoAluno(alunoId, arquivo));
    }

    @PutMapping(path = "/alunos/{alunoId}/foto", consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public FotoResponse definirFotoAluno(
            @PathVariable UUID alunoId,
            @Valid @RequestBody FotoUrlRequest request) {
        return new FotoResponse(usuarioService.definirFotoAluno(alunoId, request.fotoUrl()));
    }

    @GetMapping("/alunos/{alunoId}")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id() == #p0")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Consulta os dados de um aluno")
    public AlunoResponse buscarAluno(@PathVariable UUID alunoId) {
        return usuarioService.buscarAluno(alunoId);
    }

    @PutMapping("/alunos/{alunoId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Atualiza os dados de um aluno")
    public AlunoResponse atualizarAluno(@PathVariable UUID alunoId,
            @Valid @RequestBody AtualizarAlunoRequest request) {
        return usuarioService.atualizarAluno(alunoId, request);
    }

    @DeleteMapping("/alunos/{alunoId}/foto")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Remove a foto do aluno")
    public ResponseEntity<Void> removerFoto(@PathVariable UUID alunoId) {
        usuarioService.removerFoto(alunoId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/alunos/{alunoId}/ativo")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Ativa ou desativa um aluno")
    public ResponseEntity<Void> atualizarAtivo(@PathVariable UUID alunoId,
            @Valid @RequestBody AtualizarAtivoRequest request) {
        usuarioService.atualizarAtivo(alunoId, request.ativo());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/alunos/{alunoId}/senha-temporaria")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Define uma senha temporária para o aluno")
    public ResponseEntity<Void> definirSenhaTemporaria(@PathVariable UUID alunoId,
            @Valid @RequestBody SenhaTemporariaRequest request) {
        usuarioService.definirSenhaTemporaria(alunoId, request);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/alunos/{alunoId}/sessoes")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Encerra as sessões do aluno")
    public ResponseEntity<Void> revogarSessoes(@PathVariable UUID alunoId) {
        usuarioService.revogarSessoes(alunoId);
        return ResponseEntity.noContent().build();
    }

    public record FotoResponse(String fotoUrl) {
    }
}
