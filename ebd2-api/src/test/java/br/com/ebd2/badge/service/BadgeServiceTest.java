package br.com.ebd2.badge.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.badge.dto.ConcederBadgeRequest;
import br.com.ebd2.badge.dto.CriarBadgeRequest;
import br.com.ebd2.badge.repository.BadgeRepository;
import br.com.ebd2.comum.web.ErroApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class BadgeServiceTest {

    private final BadgeRepository repository = org.mockito.Mockito.mock(BadgeRepository.class);
    private BadgeService service;

    @BeforeEach
    void setUp() {
        service = new BadgeService(repository);
    }

    @Test
    void criaBadgePersonalizadoComImagemHttps() {
        UUID id = UUID.randomUUID();
        var request = new CriarBadgeRequest("Visitante", "Badge especial",
                "https://cdn.example.com/badge.png");
        var response = new br.com.ebd2.badge.dto.BadgeCatalogoResponse(
                id, null, "Visitante", "Badge especial", "PERSONALIZADO",
                "https://cdn.example.com/badge.png");
        when(repository.criar(request)).thenReturn(response);

        var criado = service.criar(request);

        assertEquals("PERSONALIZADO", criado.tipo());
        verify(repository).criar(request);
    }

    @Test
    void rejeitaImagemHttp() {
        var request = new CriarBadgeRequest("Visitante", null,
                "http://cdn.example.com/badge.png");

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.criar(request));

        assertEquals("VALIDACAO", erro.codigo());
        verify(repository, never()).criar(request);
    }

    @Test
    void concedeBadgeUmaVezERestauraRemovido() {
        UUID alunoId = UUID.randomUUID();
        UUID badgeId = UUID.randomUUID();
        when(repository.existeAluno(alunoId)).thenReturn(true);
        when(repository.buscar(badgeId)).thenReturn(java.util.Optional.of(
                new br.com.ebd2.badge.dto.BadgeCatalogoResponse(
                        badgeId, null, "Badge", null, "PERSONALIZADO",
                        "https://cdn.example.com/badge.png")));
        when(repository.concedidoAtivo(alunoId, badgeId)).thenReturn(false);

        service.conceder(alunoId.toString(), new ConcederBadgeRequest(badgeId));

        verify(repository).conceder(alunoId, badgeId);
    }

    @Test
    void rejeitaBadgeJaConcedido() {
        UUID alunoId = UUID.randomUUID();
        UUID badgeId = UUID.randomUUID();
        when(repository.existeAluno(alunoId)).thenReturn(true);
        when(repository.buscar(badgeId)).thenReturn(java.util.Optional.of(
                new br.com.ebd2.badge.dto.BadgeCatalogoResponse(
                        badgeId, null, "Badge", null, "PERSONALIZADO",
                        "https://cdn.example.com/badge.png")));
        when(repository.concedidoAtivo(alunoId, badgeId)).thenReturn(true);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.conceder(alunoId.toString(), new ConcederBadgeRequest(badgeId)));

        assertEquals("BADGE_JA_CONCEDIDO", erro.codigo());
        verify(repository, never()).conceder(alunoId, badgeId);
    }
}
