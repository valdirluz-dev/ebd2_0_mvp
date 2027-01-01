package br.com.ebd2.comum.parametro;

import java.util.List;
import java.util.Map;
import java.util.Set;

import br.com.ebd2.comum.web.ErroApiException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ParametroService {

    private static final Set<String> CHAVES_PERCENTUAIS = Set.of(
            "FREQUENCIA_MINIMA_PREMIO_PCT",
            "PRESENCA_MINIMA_ATIVO_PCT");
    private static final Set<String> CHAVES_CONTAGEM_MINIMA_UM = Set.of(
            "LOGIN_TENTATIVAS_MAX",
            "JUSTIFICATIVA_REJEICOES_MAX",
            "SESSOES_ATIVAS_MAX",
            "VISITAS_PARA_DECISAO",
            "BADGE_ACIMA_MEDIA_AULAS_MIN",
            "LOGIN_BLOQUEIO_MINUTOS");
    private static final Map<String, Integer> VALORES_PADRAO = Map.ofEntries(
            Map.entry("DRACMAS_VISITANTE_CONVERTIDO", 8),
            Map.entry("DRACMAS_VISITANTE_NAO_CONVERTIDO", 10),
            Map.entry("VISITAS_PARA_DECISAO", 3),
            Map.entry("LIMITE_EXTRAS_TOP3_TRIMESTRE", 20),
            Map.entry("DRACMAS_ANIVERSARIO", 20),
            Map.entry("DRACMAS_ANIVERSARIO_TOP3", 10),
            Map.entry("FREQUENCIA_MINIMA_PREMIO_PCT", 80),
            Map.entry("PRESENCA_MINIMA_ATIVO_PCT", 40),
            Map.entry("LOGIN_TENTATIVAS_MAX", 5),
            Map.entry("LOGIN_BLOQUEIO_MINUTOS", 30),
            Map.entry("JUSTIFICATIVA_REJEICOES_MAX", 3),
            Map.entry("SESSOES_ATIVAS_MAX", 5),
            Map.entry("BADGE_ACIMA_MEDIA_AULAS_MIN", 3));

    private final JdbcTemplate jdbc;

    public ParametroService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int obter(String chave) {
        Integer valor = jdbc.query("""
                select valor from parametro where chave = ?
                """, rs -> rs.next() ? rs.getInt("valor") : null, chave);
        if (valor == null) {
            Integer padrao = VALORES_PADRAO.get(chave);
            if (padrao == null) {
                throw new IllegalStateException("Parâmetro obrigatório não cadastrado: " + chave);
            }
            return padrao;
        }
        return valor;
    }

    public static int padrao(String chave) {
        Integer padrao = VALORES_PADRAO.get(chave);
        if (padrao == null) {
            throw new IllegalStateException("Parâmetro sem padrão cadastrado: " + chave);
        }
        return padrao;
    }

    @Transactional(readOnly = true)
    public List<ParametroResponse> listar() {
        return jdbc.query("""
                select chave, valor, descricao
                  from parametro
                 order by chave
                """, (rs, rowNum) -> new ParametroResponse(
                rs.getString("chave"),
                rs.getInt("valor"),
                rs.getString("descricao")));
    }

    @Transactional
    public ParametroResponse atualizar(String chave, int valor) {
        Map<String, Integer> atual = jdbc.query("""
                select chave, valor, descricao
                  from parametro
                 where chave = ?
                 for update
                """, rs -> rs.next()
                ? Map.of("valor", rs.getInt("valor"))
                : null, chave);
        if (atual == null) {
            throw new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                    "Parâmetro não encontrado", Map.of("chave", chave));
        }
        validar(chave, valor);
        jdbc.update("update parametro set valor = ? where chave = ?", valor, chave);
        return jdbc.queryForObject("""
                select chave, valor, descricao
                  from parametro
                 where chave = ?
                """, (rs, rowNum) -> new ParametroResponse(
                rs.getString("chave"), rs.getInt("valor"), rs.getString("descricao")), chave);
    }

    private void validar(String chave, int valor) {
        if (valor < 0) {
            throw erroValidacao("O valor do parâmetro deve ser inteiro maior ou igual a zero");
        }
        if (CHAVES_PERCENTUAIS.contains(chave) && valor > 100) {
            throw erroValidacao("O valor percentual deve estar entre 0 e 100");
        }
        if (CHAVES_CONTAGEM_MINIMA_UM.contains(chave) && valor < 1) {
            throw erroValidacao("O valor desta contagem deve ser maior ou igual a 1");
        }
    }

    private ErroApiException erroValidacao(String mensagem) {
        return new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO", mensagem);
    }

    public record ParametroResponse(String chave, int valor, String descricao) {
    }
}
