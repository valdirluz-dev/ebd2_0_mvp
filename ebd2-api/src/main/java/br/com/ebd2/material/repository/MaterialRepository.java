package br.com.ebd2.material.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class MaterialRepository {

    private final JdbcTemplate jdbc;

    public MaterialRepository(@Qualifier("jdbcTemplate") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Material> listarAtivos() {
        return jdbc.query("""
                SELECT id, titulo, descricao, categoria, tipo_conteudo, url,
                       nome_arquivo, preview_url, ordem, ativo, arquivo_id
                FROM material
                WHERE ativo = TRUE
                ORDER BY ordem NULLS LAST, titulo
                """, this::mapear);
    }

    public Optional<Material> buscar(UUID id) {
        return jdbc.query("""
                SELECT id, titulo, descricao, categoria, tipo_conteudo, url,
                       nome_arquivo, preview_url, ordem, ativo, arquivo_id
                FROM material
                WHERE id = ?
                """, this::mapear, id).stream().findFirst();
    }

    public void criar(Material material) {
        jdbc.update("""
                INSERT INTO material
                    (id, titulo, descricao, categoria, tipo_conteudo, url,
                     nome_arquivo, preview_url, ordem, ativo, arquivo_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                material.id(), material.titulo(), material.descricao(), material.categoria().name(),
                material.tipoConteudo().name(), material.url(), material.nomeArquivo(),
                material.previewUrl(), material.ordem(), material.ativo(), material.arquivoId());
    }

    public void atualizar(Material material) {
        jdbc.update("""
                UPDATE material
                SET titulo = ?, descricao = ?, categoria = ?, tipo_conteudo = ?, url = ?,
                    nome_arquivo = ?, preview_url = ?, ordem = ?, ativo = ?, arquivo_id = ?
                WHERE id = ?
                """,
                material.titulo(), material.descricao(), material.categoria().name(),
                material.tipoConteudo().name(), material.url(), material.nomeArquivo(),
                material.previewUrl(), material.ordem(), material.ativo(), material.arquivoId(),
                material.id());
    }

    public void excluir(UUID id) {
        jdbc.update("DELETE FROM material WHERE id = ?", id);
    }

    private Material mapear(ResultSet resultSet, int rowNum) throws SQLException {
        return new Material(
                resultSet.getObject("id", UUID.class),
                resultSet.getString("titulo"),
                resultSet.getString("descricao"),
                CategoriaMaterial.valueOf(resultSet.getString("categoria")),
                TipoConteudo.valueOf(resultSet.getString("tipo_conteudo")),
                resultSet.getString("url"),
                resultSet.getString("nome_arquivo"),
                resultSet.getString("preview_url"),
                (Integer) resultSet.getObject("ordem"),
                resultSet.getBoolean("ativo"),
                resultSet.getObject("arquivo_id", UUID.class));
    }

    public record Material(
            UUID id,
            String titulo,
            String descricao,
            CategoriaMaterial categoria,
            TipoConteudo tipoConteudo,
            String url,
            String nomeArquivo,
            String previewUrl,
            Integer ordem,
            boolean ativo,
            UUID arquivoId) {
    }
}
