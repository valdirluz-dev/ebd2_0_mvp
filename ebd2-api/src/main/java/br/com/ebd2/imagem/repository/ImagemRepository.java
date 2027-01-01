package br.com.ebd2.imagem.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ImagemRepository {

    private final JdbcTemplate jdbc;

    public ImagemRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean urlEmUso(String url) {
        Boolean emUso = jdbc.queryForObject("""
                select exists(select 1 from usuario where foto_caminho = ?)
                    or exists(select 1 from produto where imagem_url = ?)
                    or exists(select 1 from badge where imagem_caminho = ?)
                    or exists(select 1 from material where preview_url = ?)
                """, Boolean.class, url, url, url, url);
        return Boolean.TRUE.equals(emUso);
    }
}
