package br.com.ebd2.badge.service;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.badge.dto.AtualizarBadgeRequest;
import br.com.ebd2.badge.dto.BadgeAlunoResponse;
import br.com.ebd2.badge.dto.BadgeCatalogoResponse;
import br.com.ebd2.badge.dto.ConcederBadgeRequest;
import br.com.ebd2.badge.dto.CriarBadgeRequest;
import br.com.ebd2.badge.repository.BadgeRepository;
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BadgeService {

    private final BadgeRepository repository;

    public BadgeService(BadgeRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<BadgeCatalogoResponse> listarCatalogo() {
        return repository.listarCatalogo();
    }

    @Transactional
    public BadgeCatalogoResponse criar(CriarBadgeRequest request) {
        validarImagemHttps(request.imagemUrl());
        return repository.criar(request);
    }

    @Transactional
    public BadgeCatalogoResponse atualizar(UUID id, AtualizarBadgeRequest request) {
        validarImagemHttps(request.imagemUrl());
        BadgeCatalogoResponse atual = repository.buscar(id)
                .orElseThrow(() -> naoEncontrado("Badge"));
        if ("PERSONALIZADO".equals(atual.tipo())) {
            if (request.nome() == null || request.nome().isBlank()) {
                throw validacao("O nome é obrigatório");
            }
            if (request.nome().length() > 60) {
                throw validacao("O nome deve ter no máximo 60 caracteres");
            }
        }
        return repository.atualizar(id, request)
                .orElseThrow(() -> naoEncontrado("Badge"));
    }

    @Transactional(readOnly = true)
    public List<BadgeAlunoResponse> listarDoAluno(String alunoId) {
        UUID id = resolverAlunoId(alunoId);
        if (!repository.existeAluno(id)) {
            throw naoEncontrado("Aluno");
        }
        return repository.listarConcedidos(id);
    }

    @Transactional
    public void conceder(String alunoId, ConcederBadgeRequest request) {
        UUID id = resolverAlunoId(alunoId);
        if (!repository.existeAluno(id)) {
            throw naoEncontrado("Aluno");
        }
        if (repository.buscar(request.badgeId()).isEmpty()) {
            throw naoEncontrado("Badge");
        }
        if (repository.concedidoAtivo(id, request.badgeId())) {
            throw conflito("BADGE_JA_CONCEDIDO", "Badge já concedido ao aluno");
        }
        repository.conceder(id, request.badgeId());
    }

    @Transactional
    public void remover(String alunoId, UUID badgeId) {
        UUID id = resolverAlunoId(alunoId);
        if (!repository.existeAluno(id)) {
            throw naoEncontrado("Aluno");
        }
        if (!repository.concedidoAtivo(id, badgeId)) {
            throw naoEncontrado("Badge");
        }
        repository.remover(id, badgeId);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<String> concederAutomaticoSeNovo(UUID alunoId, String codigo) {
        return repository.concederPorCodigoSeNovo(alunoId, codigo);
    }

    private UUID resolverAlunoId(String alunoId) {
        if (!"me".equalsIgnoreCase(alunoId)) {
            try {
                return UUID.fromString(alunoId);
            } catch (IllegalArgumentException exception) {
                throw naoEncontrado("Aluno");
            }
        }
        UsuarioPrincipal principal = UsuarioLogado.usuarioAtual();
        if (principal == null) {
            throw new ErroApiException(HttpStatus.UNAUTHORIZED,
                    "TOKEN_AUSENTE_OU_INVALIDO", "Autenticação necessária");
        }
        if (!"ALUNO".equals(principal.perfil())) {
            throw naoEncontrado("Aluno");
        }
        return principal.id();
    }

    private void validarImagemHttps(String imagemUrl) {
        if (imagemUrl == null) {
            throw validacao("A imagem deve usar uma URL HTTPS válida");
        }
        try {
            URI uri = URI.create(imagemUrl);
            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || uri.getHost() == null || uri.getHost().isBlank()) {
                throw validacao("A imagem deve usar uma URL HTTPS válida");
            }
        } catch (IllegalArgumentException exception) {
            throw validacao("A imagem deve usar uma URL HTTPS válida");
        }
    }

    private ErroApiException validacao(String mensagem) {
        return new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO", mensagem, Map.of());
    }

    private ErroApiException naoEncontrado(String tipo) {
        return new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", tipo + " não encontrado");
    }

    private ErroApiException conflito(String codigo, String mensagem) {
        return new ErroApiException(HttpStatus.CONFLICT, codigo, mensagem);
    }
}
