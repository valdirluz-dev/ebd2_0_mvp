package br.com.ebd2.badge.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.badge.dto.AtualizarBadgeRequest;
import br.com.ebd2.badge.dto.BadgeAlunoResponse;
import br.com.ebd2.badge.dto.BadgeCatalogoResponse;
import br.com.ebd2.badge.dto.CriarBadgeRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class BadgeRepository {

    private final JdbcTemplate jdbc;

    public BadgeRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<BadgeCatalogoResponse> listarCatalogo() {
        return jdbc.query("""
                select id, codigo, nome, descricao, automatico, imagem_caminho
                  from badge
                 order by lower(nome), id
                """, (rs, rowNum) -> new BadgeCatalogoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("codigo"),
                rs.getString("nome"),
                rs.getString("descricao"),
                rs.getBoolean("automatico") ? "SISTEMA" : "PERSONALIZADO",
                rs.getString("imagem_caminho")));
    }

    public Optional<BadgeCatalogoResponse> buscar(UUID id) {
        return jdbc.query("""
                select id, codigo, nome, descricao, automatico, imagem_caminho
                  from badge
                 where id = ?
                """, (rs, rowNum) -> new BadgeCatalogoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("codigo"),
                rs.getString("nome"),
                rs.getString("descricao"),
                rs.getBoolean("automatico") ? "SISTEMA" : "PERSONALIZADO",
                rs.getString("imagem_caminho")), id).stream().findFirst();
    }

    public BadgeCatalogoResponse criar(CriarBadgeRequest request) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into badge (id, nome, descricao, imagem_caminho, automatico)
                values (?, ?, ?, ?, false)
                """, id, request.nome().strip(), request.descricao(), request.imagemUrl());
        return buscar(id).orElseThrow();
    }

    public Optional<BadgeCatalogoResponse> atualizar(UUID id, AtualizarBadgeRequest request) {
        BadgeCatalogoResponse atual = buscar(id).orElse(null);
        if (atual == null) {
            return Optional.empty();
        }
        if ("SISTEMA".equals(atual.tipo())) {
            jdbc.update("update badge set imagem_caminho = ? where id = ?", request.imagemUrl(), id);
        } else {
            jdbc.update("""
                    update badge
                       set nome = ?, descricao = ?, imagem_caminho = ?
                     where id = ?
                    """, request.nome().strip(), request.descricao(), request.imagemUrl(), id);
        }
        return buscar(id);
    }

    public List<BadgeAlunoResponse> listarConcedidos(UUID alunoId) {
        return jdbc.query("""
                select b.id, b.nome, b.imagem_caminho
                  from aluno_badge ab
                  join badge b on b.id = ab.badge_id
                 where ab.aluno_id = ? and ab.removido_em is null
                 order by lower(b.nome), b.id
                """, (rs, rowNum) -> new BadgeAlunoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("nome"),
                rs.getString("imagem_caminho")), alunoId);
    }

    public boolean existeAluno(UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from usuario
                     where id = ? and perfil = 'ALUNO'
                )
                """, Boolean.class, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public Optional<Instant> estadoConcessao(UUID alunoId, UUID badgeId) {
        return jdbc.query("""
                select removido_em
                  from aluno_badge
                 where aluno_id = ? and badge_id = ?
                """, (rs, rowNum) -> {
                    Timestamp removido = rs.getTimestamp("removido_em");
                    return removido == null ? Instant.EPOCH : removido.toInstant();
                }, alunoId, badgeId).stream().findFirst();
    }

    public boolean concedidoAtivo(UUID alunoId, UUID badgeId) {
        Boolean ativo = jdbc.queryForObject("""
                select exists (
                    select 1 from aluno_badge
                     where aluno_id = ? and badge_id = ? and removido_em is null
                )
                """, Boolean.class, alunoId, badgeId);
        return Boolean.TRUE.equals(ativo);
    }

    public boolean concessaoExiste(UUID alunoId, UUID badgeId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from aluno_badge
                     where aluno_id = ? and badge_id = ?
                )
                """, Boolean.class, alunoId, badgeId);
        return Boolean.TRUE.equals(existe);
    }

    public void conceder(UUID alunoId, UUID badgeId) {
        if (concessaoExiste(alunoId, badgeId)) {
            jdbc.update("""
                    update aluno_badge
                       set removido_em = null, concedido_em = now()
                     where aluno_id = ? and badge_id = ?
                    """, alunoId, badgeId);
        } else {
            jdbc.update("""
                    insert into aluno_badge (aluno_id, badge_id)
                    values (?, ?)
                    """, alunoId, badgeId);
        }
    }

    public void concederPorCodigo(UUID alunoId, String codigo) {
        jdbc.update("""
                insert into aluno_badge (aluno_id, badge_id)
                select ?, b.id
                  from badge b
                 where b.codigo = ?
                on conflict (aluno_id, badge_id) do nothing
                """, alunoId, codigo);
    }

    public Optional<String> concederPorCodigoSeNovo(UUID alunoId, String codigo) {
        return jdbc.query("""
                with concedido as (
                    insert into aluno_badge (aluno_id, badge_id)
                    select ?, b.id
                      from badge b
                     where b.codigo = ?
                    on conflict (aluno_id, badge_id) do nothing
                    returning badge_id
                )
                select b.nome
                  from concedido c
                  join badge b on b.id = c.badge_id
                """, (rs, rowNum) -> rs.getString("nome"), alunoId, codigo)
                .stream().findFirst();
    }

    public boolean remover(UUID alunoId, UUID badgeId) {
        int atualizadas = jdbc.update("""
                update aluno_badge
                   set removido_em = now()
                 where aluno_id = ? and badge_id = ? and removido_em is null
                """, alunoId, badgeId);
        return atualizadas > 0;
    }
}
