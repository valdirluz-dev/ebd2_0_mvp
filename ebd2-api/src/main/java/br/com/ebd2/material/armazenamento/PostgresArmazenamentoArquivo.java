package br.com.ebd2.material.armazenamento;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import br.com.ebd2.material.TipoConteudo;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class PostgresArmazenamentoArquivo implements ArmazenamentoArquivo {

    private final JdbcTemplate jdbc;

    public PostgresArmazenamentoArquivo(
            @Qualifier("materiaisJdbcTemplate") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public UUID salvar(TipoConteudo tipo, byte[] conteudo) {
        try {
            UUID id = UUID.randomUUID();
            String hash = sha256(conteudo);
            String contentType = switch (tipo) {
                case PDF -> "application/pdf";
                case PAGINA -> "text/html";
                case LINK -> throw new IllegalArgumentException(
                        "Conteúdo LINK não pode ser armazenado como arquivo");
            };
            jdbc.update("""
                    INSERT INTO arquivo (id, tipo, content_type, conteudo, tamanho_bytes, sha256)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, id, tipo.name(), contentType, conteudo, conteudo.length, hash);
            return id;
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    public byte[] ler(UUID id) {
        try {
            return jdbc.queryForObject(
                    "SELECT conteudo FROM arquivo WHERE id = ?",
                    (resultSet, rowNum) -> resultSet.getBytes("conteudo"),
                    id);
        } catch (EmptyResultDataAccessException exception) {
            throw new ArquivoNaoEncontradoException(id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    public String lerHash(UUID id) {
        try {
            return jdbc.queryForObject(
                    "SELECT sha256 FROM arquivo WHERE id = ?",
                    String.class,
                    id);
        } catch (EmptyResultDataAccessException exception) {
            throw new ArquivoNaoEncontradoException(id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    public Map<UUID, Long> tamanhos(List<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        try {
            String placeholders = ids.stream().map(ignored -> "?").collect(Collectors.joining(","));
            return jdbc.query("""
                    SELECT id, tamanho_bytes FROM arquivo WHERE id IN (%s)
                    """.formatted(placeholders), resultSet -> {
                Map<UUID, Long> tamanhos = new java.util.HashMap<>();
                while (resultSet.next()) {
                    tamanhos.put(resultSet.getObject("id", UUID.class),
                            resultSet.getLong("tamanho_bytes"));
                }
                return Map.copyOf(tamanhos);
            }, ids.toArray());
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    public void excluir(UUID id) {
        try {
            jdbc.update("DELETE FROM arquivo WHERE id = ?", id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    private String sha256(byte[] conteudo) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(conteudo);
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 não disponível", exception);
        }
    }
}
