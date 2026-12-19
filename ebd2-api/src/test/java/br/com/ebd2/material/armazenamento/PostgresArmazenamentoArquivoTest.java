package br.com.ebd2.material.armazenamento;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.UUID;

import br.com.ebd2.material.TipoConteudo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

class PostgresArmazenamentoArquivoTest {

    private JdbcTemplate jdbc;
    private PostgresArmazenamentoArquivo armazenamento;

    @BeforeEach
    void setUp() {
        jdbc = mock(JdbcTemplate.class);
        armazenamento = new PostgresArmazenamentoArquivo(jdbc);
    }

    @Test
    void salvarPdfPersistsTypeAndContentType() {
        byte[] conteudo = "%PDF-document".getBytes();

        armazenamento.salvar(TipoConteudo.PDF, conteudo);

        verify(jdbc).update(contains("INSERT INTO arquivo"), any(UUID.class),
                eq("PDF"), eq("application/pdf"), same(conteudo),
                eq(conteudo.length), anyString());
    }

    @Test
    void salvarPaginaPersistsTypeAndContentType() {
        byte[] conteudo = "<html/>".getBytes();

        armazenamento.salvar(TipoConteudo.PAGINA, conteudo);

        verify(jdbc).update(contains("INSERT INTO arquivo"), any(UUID.class),
                eq("PAGINA"), eq("text/html"), same(conteudo),
                eq(conteudo.length), anyString());
    }

    @Test
    void leituraEExclusaoContinuamUsandoJdbcTemplate() {
        UUID id = UUID.randomUUID();
        byte[] conteudo = {1, 2, 3};
        when(jdbc.queryForObject(eq("SELECT conteudo FROM arquivo WHERE id = ?"),
                any(RowMapper.class), eq(id))).thenReturn(conteudo);

        assertArrayEquals(conteudo, armazenamento.ler(id));
        armazenamento.excluir(id);

        verify(jdbc).queryForObject(eq("SELECT conteudo FROM arquivo WHERE id = ?"),
                any(RowMapper.class), eq(id));
        verify(jdbc).update(eq("DELETE FROM arquivo WHERE id = ?"), eq(id));
    }

    @Test
    void hashCanStillBeRead() {
        UUID id = UUID.randomUUID();
        when(jdbc.queryForObject("SELECT sha256 FROM arquivo WHERE id = ?",
                String.class, id)).thenReturn("hash");

        assertEquals("hash", armazenamento.lerHash(id));
    }
}
