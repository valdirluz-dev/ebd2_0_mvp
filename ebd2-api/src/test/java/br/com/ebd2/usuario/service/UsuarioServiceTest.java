package br.com.ebd2.usuario.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.security.RevokedSessionRegistry;
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.usuario.dto.PatchMeRequest;
import br.com.ebd2.usuario.model.Usuario;
import br.com.ebd2.usuario.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class UsuarioServiceTest {

    private final UsuarioRepository usuarios = org.mockito.Mockito.mock(UsuarioRepository.class);
    private final UsuarioWriteService writes = org.mockito.Mockito.mock(UsuarioWriteService.class);
    private final RevokedSessionRegistry revokedSessions =
            org.mockito.Mockito.mock(RevokedSessionRegistry.class);
    private final JsonMapper jsonMapper = JsonMapper.builder().build();
    private UsuarioService service;

    @BeforeEach
    void setUp() {
        service = new UsuarioService(usuarios, writes, revokedSessions);
    }

    @Test
    void patchMeDistinguishesMissingFieldsFromExplicitNull() throws Exception {
        UUID id = UUID.randomUUID();
        Usuario usuario = usuario(id);
        when(usuarios.buscarPorId(id)).thenReturn(Optional.of(usuario), Optional.of(usuarioComBio(id, null)));
        PatchMeRequest request = jsonMapper.readValue("{\"bio\":null}", PatchMeRequest.class);

        var response = UsuarioLogado.executarComo(principal(id),
                () -> service.atualizarMeuPerfil(request));

        assertTrue(request.campos().has("bio"));
        assertTrue(request.campos().get("bio").isNull());
        assertEquals("aluno", response.nomeUsuario());
        assertNull(response.bio());
        assertEquals("https://exemplo.com/foto.png", response.fotoUrl());
        verify(writes).atualizarPerfil(id, "aluno", null, "https://exemplo.com/foto.png");
    }

    @Test
    void patchMeRejectsNonHttpsPhotoUrlWithoutWriting() throws Exception {
        UUID id = UUID.randomUUID();
        when(usuarios.buscarPorId(id)).thenReturn(Optional.of(usuario(id)));
        PatchMeRequest request = jsonMapper.readValue(
                "{\"fotoUrl\":\"http://exemplo.com/foto.png\"}", PatchMeRequest.class);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> UsuarioLogado.executarComo(principal(id),
                        () -> service.atualizarMeuPerfil(request)));

        assertEquals("VALIDACAO", erro.codigo());
        verify(writes, never()).atualizarPerfil(id, "aluno", null, null);
    }

    @Test
    void patchMeAppliesAcquiredBackground() throws Exception {
        UUID id = UUID.randomUUID();
        UUID backgroundId = UUID.randomUUID();
        Usuario usuario = usuario(id);
        when(usuarios.buscarPorId(id)).thenReturn(Optional.of(usuario));
        when(usuarios.alunoAdquiriuBackground(id, backgroundId)).thenReturn(true);
        PatchMeRequest request = jsonMapper.readValue(
                "{\"backgroundProdutoId\":\"" + backgroundId + "\"}", PatchMeRequest.class);

        UsuarioLogado.executarComo(principal(id),
                () -> service.atualizarMeuPerfil(request));

        verify(usuarios).atualizarBackground(id, backgroundId);
    }

    @Test
    void patchMeRejectsUnacquiredBackground() throws Exception {
        UUID id = UUID.randomUUID();
        UUID backgroundId = UUID.randomUUID();
        when(usuarios.buscarPorId(id)).thenReturn(Optional.of(usuario(id)));
        when(usuarios.alunoAdquiriuBackground(id, backgroundId)).thenReturn(false);
        PatchMeRequest request = jsonMapper.readValue(
                "{\"backgroundProdutoId\":\"" + backgroundId + "\"}", PatchMeRequest.class);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> UsuarioLogado.executarComo(principal(id),
                        () -> service.atualizarMeuPerfil(request)));

        assertEquals("BACKGROUND_NAO_ADQUIRIDO", erro.codigo());
        verify(usuarios, never()).atualizarBackground(id, backgroundId);
    }

    @Test
    void deactivatingStudentRevokesItsSessionsImmediately() {
        UUID alunoId = UUID.randomUUID();
        UUID sessaoId = UUID.randomUUID();
        when(usuarios.buscarAluno(alunoId)).thenReturn(Optional.of(
                new UsuarioRepository.AlunoResumo(alunoId, "aluno", "Nome",
                        LocalDate.of(2010, 1, 1), null, null, true, 0)));
        when(writes.atualizarAtivo(alunoId, false)).thenReturn(List.of(sessaoId));
        UsuarioPrincipal professor = new UsuarioPrincipal(UUID.randomUUID(), "professor",
                "PROFESSOR", UUID.randomUUID(), false);

        UsuarioLogado.executarComo(professor, () -> service.atualizarAtivo(alunoId, false));

        verify(writes).atualizarAtivo(alunoId, false);
        verify(revokedSessions).revogar(sessaoId);
    }

    @Test
    void professorCannotDeactivateOwnAccount() {
        UUID professorId = UUID.randomUUID();
        UsuarioPrincipal professor = new UsuarioPrincipal(professorId, "professor",
                "PROFESSOR", UUID.randomUUID(), false);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> UsuarioLogado.executarComo(professor,
                        () -> service.atualizarAtivo(professorId, false)));

        assertEquals("SEM_PERMISSAO", erro.codigo());
        verify(writes, never()).atualizarAtivo(professorId, false);
    }

    private Usuario usuario(UUID id) {
        return usuarioComBio(id, "Bio");
    }

    private Usuario usuarioComBio(UUID id, String bio) {
        return new Usuario(id, "aluno", "Nome", "ALUNO", "hash", false,
                null, bio, "https://exemplo.com/foto.png", null, null, true, 0, null);
    }

    private UsuarioPrincipal principal(UUID id) {
        return new UsuarioPrincipal(id, "aluno", "ALUNO", UUID.randomUUID(), false);
    }
}
