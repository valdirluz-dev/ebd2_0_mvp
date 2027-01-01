package br.com.ebd2.imagem.armazenamento;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PostgresArmazenamentoImagem implements ArmazenamentoImagem {

    private final JdbcTemplate jdbc;

    public PostgresArmazenamentoImagem(
            @Qualifier("materiaisJdbcTemplate") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void salvar(UUID id, String contentType, byte[] conteudo, UUID enviadoPor) {
        try {
            jdbc.update("""
                    INSERT INTO imagem (id, content_type, tamanho_bytes, conteudo, enviado_por)
                    VALUES (?, ?, ?, ?, ?)
                    """, id, contentType, conteudo.length, conteudo, enviadoPor);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }

    @Override
    public ImagemArmazenada ler(UUID id) {
        try {
            return jdbc.queryForObject("""
                    SELECT content_type, conteudo FROM imagem WHERE id = ?
                    """, (resultSet, rowNum) -> new ImagemArmazenada(
                    resultSet.getString("content_type"), resultSet.getBytes("conteudo")), id);
        } catch (EmptyResultDataAccessException exception) {
            throw new ImagemNaoEncontradaException();
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }

    @Override
    public boolean existe(UUID id) {
        try {
            Boolean existe = jdbc.queryForObject(
                    "SELECT EXISTS (SELECT 1 FROM imagem WHERE id = ?)",
                    Boolean.class,
                    id);
            return Boolean.TRUE.equals(existe);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }

    @Override
    public void excluir(UUID id) {
        try {
            jdbc.update("DELETE FROM imagem WHERE id = ?", id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }
}
