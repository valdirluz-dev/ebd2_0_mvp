package br.com.ebd2.sugestao.repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.dto.MensagemSugestaoRequest;
import br.com.ebd2.sugestao.dto.MensagemSugestaoResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class MensagemSugestaoRepository {

    private final JdbcTemplate jdbc;

    public MensagemSugestaoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<MensagemSugestaoResponse> listar(CasoSugestao caso, CriterioGrupo criterioGrupo,
            Boolean ativa, int limite, long deslocamento) {
        Consulta consulta = consulta(caso, criterioGrupo, ativa);
        var parametros = new ArrayList<>(consulta.parametros());
        parametros.add(limite);
        parametros.add(deslocamento);
        return jdbc.query("""
                select id, texto, chave_combinacao, ativa
                  from mensagem_sugestao
                  %s
                 order by created_at desc, id
                 limit ? offset ?
                """.formatted(consulta.where()), (rs, rowNum) -> resposta(
                rs.getObject("id", UUID.class),
                rs.getString("texto"),
                rs.getString("chave_combinacao"),
                rs.getBoolean("ativa")), parametros.toArray());
    }

    public long contar(CasoSugestao caso, CriterioGrupo criterioGrupo, Boolean ativa) {
        Consulta consulta = consulta(caso, criterioGrupo, ativa);
        Long total = jdbc.queryForObject("select count(*) from mensagem_sugestao " + consulta.where(),
                Long.class, consulta.parametros().toArray());
        return total == null ? 0 : total;
    }

    public MensagemSugestaoResponse criar(MensagemSugestaoRequest request) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into mensagem_sugestao (id, chave_combinacao, texto, ativa)
                values (?, ?, ?, ?)
                """, id, chaveCombinacao(request.caso(), request.criterioGrupo()),
                request.texto(), request.ativa());
        return new MensagemSugestaoResponse(
                id, request.texto(), request.caso(), request.criterioGrupo(), request.ativa());
    }

    public Optional<String> buscarTextoAtivoAleatorio(CasoSugestao caso, CriterioGrupo grupo) {
        String chave = caso == CasoSugestao.ACIMA_MEDIA
                ? "ACIMA_MEDIA"
                : "ABAIXO_MEDIA:" + grupo.name();
        return jdbc.query("""
                select texto
                  from mensagem_sugestao
                 where chave_combinacao = ? and ativa = true
                 order by random()
                 limit 1
                """, (rs, rowNum) -> rs.getString("texto"), chave).stream().findFirst();
    }

    public Optional<MensagemSugestaoResponse> atualizar(UUID id, MensagemSugestaoRequest request) {
        int atualizadas = jdbc.update("""
                update mensagem_sugestao
                   set chave_combinacao = ?, texto = ?, ativa = ?
                 where id = ?
                """, chaveCombinacao(request.caso(), request.criterioGrupo()),
                request.texto(), request.ativa(), id);
        if (atualizadas == 0) {
            return Optional.empty();
        }
        return Optional.of(new MensagemSugestaoResponse(
                id, request.texto(), request.caso(), request.criterioGrupo(), request.ativa()));
    }

    private static Consulta consulta(CasoSugestao caso, CriterioGrupo grupo, Boolean ativa) {
        var condicoes = new ArrayList<String>();
        var parametros = new ArrayList<Object>();
        if (caso != null) {
            condicoes.add(caso == CasoSugestao.ACIMA_MEDIA
                    ? "chave_combinacao = ?"
                    : "chave_combinacao like ?");
            parametros.add(caso == CasoSugestao.ACIMA_MEDIA ? "ACIMA_MEDIA" : "ABAIXO_MEDIA:%");
        }
        if (grupo != null) {
            condicoes.add("chave_combinacao = ?");
            parametros.add(chaveCombinacao(CasoSugestao.ABAIXO_MEDIA, grupo));
        }
        if (ativa != null) {
            condicoes.add("ativa = ?");
            parametros.add(ativa);
        }
        String where = condicoes.isEmpty() ? "" : "where " + String.join(" and ", condicoes);
        return new Consulta(where, parametros);
    }

    private static String chaveCombinacao(CasoSugestao caso, CriterioGrupo grupo) {
        return caso == CasoSugestao.ACIMA_MEDIA
                ? caso.name()
                : caso.name() + ":" + grupo.name();
    }

    private static MensagemSugestaoResponse resposta(UUID id, String texto, String chave, boolean ativa) {
        if (CasoSugestao.ACIMA_MEDIA.name().equals(chave)) {
            return new MensagemSugestaoResponse(id, texto, CasoSugestao.ACIMA_MEDIA, null, ativa);
        }
        String grupo = chave.substring((CasoSugestao.ABAIXO_MEDIA.name() + ":").length());
        return new MensagemSugestaoResponse(
                id, texto, CasoSugestao.ABAIXO_MEDIA, CriterioGrupo.valueOf(grupo), ativa);
    }

    private record Consulta(String where, List<Object> parametros) {
    }
}
