package br.com.ebd2.loja.repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.dto.ProdutoResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ProdutoRepository {

    private final JdbcTemplate jdbc;

    public ProdutoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<ProdutoResponse> listar(String tipo, boolean incluirInativos) {
        return listar(tipo, incluirInativos, null);
    }

    public List<ProdutoResponse> listar(String tipo, boolean incluirInativos, UUID alunoId) {
        StringBuilder sql = new StringBuilder("""
                select p.id, p.nome, p.descricao, p.tipo, p.preco, p.imagem_url, p.ativo,
                       case when p.tipo = 'DIGITAL' and ?::uuid is not null then exists (
                           select 1
                             from vw_backgrounds_do_aluno b
                            where b.aluno_id = ?::uuid and b.produto_id = p.id
                       ) else null end as ja_adquirido
                  from produto p
                 where true
                """);
        List<Object> parametros = new ArrayList<>();
        parametros.add(alunoId);
        parametros.add(alunoId);
        if (tipo != null) {
            sql.append(" and p.tipo = ?");
            parametros.add(tipo);
        }
        if (!incluirInativos) {
            sql.append(" and p.ativo = true");
        }
        sql.append(" order by lower(p.nome), p.id");
        return jdbc.query(sql.toString(), ProdutoRepository::mapearProduto, parametros.toArray());
    }

    public Optional<ProdutoResponse> buscar(UUID id) {
        return buscar(id, null);
    }

    public Optional<ProdutoResponse> buscar(UUID id, UUID alunoId) {
        return jdbc.query("""
                select p.id, p.nome, p.descricao, p.tipo, p.preco, p.imagem_url, p.ativo,
                       case when p.tipo = 'DIGITAL' and ?::uuid is not null then exists (
                           select 1
                             from vw_backgrounds_do_aluno b
                            where b.aluno_id = ?::uuid and b.produto_id = p.id
                       ) else null end as ja_adquirido
                  from produto p
                 where p.id = ?
                """, ProdutoRepository::mapearProduto, alunoId, alunoId, id).stream().findFirst();
    }

    public UUID criar(String nome, String descricao, String tipo,
            Integer precoDracmas, String imagemUrl) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into produto (id, nome, descricao, tipo, preco, imagem_url, ativo)
                values (?, ?, ?, ?, ?, ?, true)
                """, id, nome, descricao, tipo, precoDracmas, imagemUrl);
        return id;
    }

    public void atualizar(UUID id, String nome, String descricao,
            Integer precoDracmas, String imagemUrl, boolean ativo) {
        jdbc.update("""
                update produto
                   set nome = ?, descricao = ?, preco = ?, imagem_url = ?, ativo = ?
                 where id = ?
                """, nome, descricao, precoDracmas, imagemUrl, ativo, id);
    }

    private static ProdutoResponse mapearProduto(java.sql.ResultSet rs, int rowNum)
            throws java.sql.SQLException {
        Integer preco = rs.getObject("preco", Integer.class);
        String situacaoPreco = preco == null ? "EM_BREVE" : preco == 0 ? "GRATUITO" : "COM_PRECO";
        return new ProdutoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("nome"),
                rs.getString("descricao"),
                rs.getString("tipo"),
                preco,
                situacaoPreco,
                rs.getString("imagem_url"),
                rs.getBoolean("ativo"),
                rs.getObject("ja_adquirido", Boolean.class));
    }
}
