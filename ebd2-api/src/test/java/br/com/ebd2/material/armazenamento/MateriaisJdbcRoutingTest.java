package br.com.ebd2.material.armazenamento;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.repository.MaterialRepository;
import br.com.ebd2.material.repository.MaterialRepository.Material;
import br.com.ebd2.material.service.MaterialService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ResultSetExtractor;
import org.springframework.jdbc.core.RowMapper;

class MateriaisJdbcRoutingTest {

    @Test
    void repositoriesAndReconciliationUseTheirAssignedDatabases() {
        JdbcTemplate principalJdbc = mock(JdbcTemplate.class);
        JdbcTemplate materiaisJdbc = mock(JdbcTemplate.class);
        UUID materialId = UUID.randomUUID();
        UUID arquivoExistente = UUID.randomUUID();
        UUID arquivoOrfao = UUID.randomUUID();
        Material material = new Material(materialId, "Apostila", null,
                CategoriaMaterial.EBOOK, TipoConteudo.PDF, null, "apostila.pdf",
                null, 0, true, arquivoExistente);
        when(principalJdbc.query(anyString(), org.mockito.ArgumentMatchers.<RowMapper<Material>>any()))
                .thenReturn(List.of(material));
        when(materiaisJdbc.query(contains("SELECT id, tamanho_bytes"),
                org.mockito.ArgumentMatchers.<ResultSetExtractor<Map<UUID, Long>>>any(),
                org.mockito.ArgumentMatchers.<Object[]>any()))
                .thenReturn(Map.of(arquivoExistente, 42L));
        when(principalJdbc.queryForObject(contains("SELECT EXISTS"), eq(Boolean.class),
                eq(arquivoExistente))).thenReturn(true);
        when(principalJdbc.queryForObject(contains("SELECT EXISTS"), eq(Boolean.class),
                eq(arquivoOrfao))).thenReturn(false);
        when(materiaisJdbc.queryForList("SELECT id FROM arquivo", UUID.class))
                .thenReturn(List.of(arquivoExistente, arquivoOrfao));

        try (var context = new AnnotationConfigApplicationContext()) {
            context.registerBean("jdbcTemplate", JdbcTemplate.class, () -> principalJdbc,
                    definition -> definition.setPrimary(true));
            context.registerBean("materiaisJdbcTemplate", JdbcTemplate.class, () -> materiaisJdbc);
            context.registerBean(MaterialRepository.class);
            context.registerBean(PostgresArmazenamentoArquivo.class);
            context.registerBean(ReconciliacaoArquivosService.class);
            context.registerBean(ValidadorArquivoMaterial.class);
            context.registerBean(ImagemService.class, () -> mock(ImagemService.class));
            context.registerBean(MaterialService.class);
            context.refresh();

            var materiais = context.getBean(MaterialService.class).listar();
            context.getBean(PostgresArmazenamentoArquivo.class).excluir(arquivoOrfao);
            List<UUID> orfaos = context.getBean(ReconciliacaoArquivosService.class).listarOrfaos();

            assertEquals(42L, materiais.getFirst().tamanhoBytes());
            assertEquals(List.of(arquivoOrfao), orfaos);
            verify(principalJdbc).query(contains("FROM material"),
                    org.mockito.ArgumentMatchers.<RowMapper<Material>>any());
            verify(materiaisJdbc).query(contains("FROM arquivo"),
                    org.mockito.ArgumentMatchers.<ResultSetExtractor<Map<UUID, Long>>>any(),
                    org.mockito.ArgumentMatchers.<Object[]>any());
            verify(principalJdbc).queryForObject(contains("SELECT EXISTS"), eq(Boolean.class),
                    eq(arquivoExistente));
            verify(principalJdbc).queryForObject(contains("SELECT EXISTS"), eq(Boolean.class),
                    eq(arquivoOrfao));
            verify(materiaisJdbc).update("DELETE FROM arquivo WHERE id = ?", arquivoOrfao);
            verify(materiaisJdbc).queryForList("SELECT id FROM arquivo", UUID.class);
        }
    }

    @Test
    void repositoryAndReconciliationDeclareExplicitQualifiers() throws Exception {
        var repositoryConstructor = MaterialRepository.class
                .getConstructor(JdbcTemplate.class);
        var reconciliationConstructor = ReconciliacaoArquivosService.class
                .getConstructor(JdbcTemplate.class, JdbcTemplate.class, ArmazenamentoArquivo.class);

        assertEquals("jdbcTemplate",
                repositoryConstructor.getParameters()[0].getAnnotation(Qualifier.class).value());
        assertEquals("jdbcTemplate",
                reconciliationConstructor.getParameters()[0].getAnnotation(Qualifier.class).value());
        assertEquals("materiaisJdbcTemplate",
                reconciliationConstructor.getParameters()[1].getAnnotation(Qualifier.class).value());
    }
}
