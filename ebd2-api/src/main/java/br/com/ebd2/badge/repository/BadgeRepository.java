package br.com.ebd2.badge.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.badge.domain.AlunoBadge;
import br.com.ebd2.badge.domain.AlunoBadgeId;
import br.com.ebd2.badge.domain.Badge;
import br.com.ebd2.badge.dto.AtualizarBadgeRequest;
import br.com.ebd2.badge.dto.BadgeAlunoResponse;
import br.com.ebd2.badge.dto.BadgeCatalogoResponse;
import br.com.ebd2.badge.dto.CriarBadgeRequest;
import org.springframework.stereotype.Repository;

@Repository
public class BadgeRepository {

    private final BadgeJpaRepository badges;
    private final AlunoBadgeJpaRepository concessoes;
    private final UsuarioBadgeJpaRepository usuarios;

    public BadgeRepository(BadgeJpaRepository badges,
            AlunoBadgeJpaRepository concessoes, UsuarioBadgeJpaRepository usuarios) {
        this.badges = badges;
        this.concessoes = concessoes;
        this.usuarios = usuarios;
    }

    public List<BadgeCatalogoResponse> listarCatalogo() {
        return badges.findAllOrderByNome().stream().map(BadgeRepository::catalogo).toList();
    }

    public Optional<BadgeCatalogoResponse> buscar(UUID id) {
        return badges.findById(id).map(BadgeRepository::catalogo);
    }

    public BadgeCatalogoResponse criar(CriarBadgeRequest request) {
        Badge badge = new Badge(UUID.randomUUID(), request.nome().strip(),
                request.descricao(), request.imagemUrl());
        return catalogo(badges.saveAndFlush(badge));
    }

    public Optional<BadgeCatalogoResponse> atualizar(UUID id, AtualizarBadgeRequest request) {
        return badges.findById(id).map(badge -> {
            if (badge.isAutomatico()) {
                badge.atualizarImagem(request.imagemUrl());
            } else {
                badge.atualizar(request.nome().strip(), request.descricao(), request.imagemUrl());
            }
            return catalogo(badges.saveAndFlush(badge));
        });
    }

    public List<BadgeAlunoResponse> listarConcedidos(UUID alunoId) {
        return concessoes.listarAtivos(alunoId).stream()
                .map(badge -> new BadgeAlunoResponse(
                        badge.getId(), badge.getNome(), badge.getImagemCaminho()))
                .toList();
    }

    public boolean existeAluno(UUID alunoId) {
        return usuarios.existsByIdAndPerfil(alunoId, "ALUNO");
    }

    public Optional<Instant> estadoConcessao(UUID alunoId, UUID badgeId) {
        return concessoes.buscarConcessao(alunoId, badgeId)
                .map(concessao -> concessao.getRemovidoEm() == null
                        ? Instant.EPOCH : concessao.getRemovidoEm());
    }

    public boolean concedidoAtivo(UUID alunoId, UUID badgeId) {
        return concessoes.existsByIdAlunoIdAndIdBadgeIdAndRemovidoEmIsNull(alunoId, badgeId);
    }

    public boolean concessaoExiste(UUID alunoId, UUID badgeId) {
        return concessoes.existsById(new AlunoBadgeId(alunoId, badgeId));
    }

    public void conceder(UUID alunoId, UUID badgeId) {
        if (concessaoExiste(alunoId, badgeId)) {
            concessoes.restaurar(alunoId, badgeId);
        } else {
            Badge badge = badges.getReferenceById(badgeId);
            concessoes.saveAndFlush(
                    new AlunoBadge(new AlunoBadgeId(alunoId, badgeId), badge));
        }
    }

    public void concederPorCodigo(UUID alunoId, String codigo) {
        concessoes.concederPorCodigo(alunoId, codigo);
    }

    public Optional<String> concederPorCodigoSeNovo(UUID alunoId, String codigo) {
        return concessoes.concederPorCodigoSeNovo(alunoId, codigo);
    }

    public boolean remover(UUID alunoId, UUID badgeId) {
        return concessoes.remover(alunoId, badgeId) > 0;
    }

    private static BadgeCatalogoResponse catalogo(Badge badge) {
        return new BadgeCatalogoResponse(
                badge.getId(), badge.getCodigo(), badge.getNome(), badge.getDescricao(),
                badge.isAutomatico() ? "SISTEMA" : "PERSONALIZADO", badge.getImagemCaminho());
    }
}
