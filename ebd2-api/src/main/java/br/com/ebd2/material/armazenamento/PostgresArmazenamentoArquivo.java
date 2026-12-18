package br.com.ebd2.material.armazenamento;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Qualifier;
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
    public UUID salvar(byte[] conteudo) {
        UUID id = UUID.randomUUID();
        String hash = sha256(conteudo);
        jdbc.update("""
                INSERT INTO arquivo (id, conteudo, tamanho_bytes, sha256)
                VALUES (?, ?, ?, ?)
                """, id, conteudo, conteudo.length, hash);
        return id;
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
        }
    }

    @Override
    public void excluir(UUID id) {
        jdbc.update("DELETE FROM arquivo WHERE id = ?", id);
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
