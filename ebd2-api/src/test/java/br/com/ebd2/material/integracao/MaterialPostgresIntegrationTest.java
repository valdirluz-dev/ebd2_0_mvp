package br.com.ebd2.material.integracao;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;

import javax.sql.DataSource;

import br.com.ebd2.badge.repository.BadgeJpaRepository;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagem;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagem.ImagemArmazenada;
import br.com.ebd2.imagem.repository.ImagemRepository;
import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.loja.repository.ProdutoJpaRepository;
import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.armazenamento.ArquivoNaoEncontradoException;
import br.com.ebd2.material.armazenamento.PostgresArmazenamentoArquivo;
import br.com.ebd2.material.armazenamento.ReconciliacaoArquivosService;
import br.com.ebd2.material.armazenamento.ValidadorArquivoMaterial;
import br.com.ebd2.material.armazenamento.domain.ArquivoEntity;
import br.com.ebd2.material.armazenamento.repository.ArquivoJpaRepository;
import br.com.ebd2.material.domain.MaterialEntity;
import br.com.ebd2.material.dto.DadosMaterialRequest;
import br.com.ebd2.material.repository.MaterialImagemReferenceJpaRepository;
import br.com.ebd2.material.repository.MaterialJpaRepository;
import br.com.ebd2.material.repository.MaterialRepository;
import br.com.ebd2.material.repository.MaterialRepository.Material;
import br.com.ebd2.material.service.MaterialService;
import br.com.ebd2.usuario.repository.UsuarioJpaRepository;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.flywaydb.core.api.configuration.FluentConfiguration;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class MaterialPostgresIntegrationTest {

    private static final UUID LEGACY_LINK_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000020");

    @Container
    private static final PostgreSQLContainer<?> PRINCIPAL_POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine");

    @Container
    private static final PostgreSQLContainer<?> MATERIAIS_POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine");

    private JdbcTemplate principalJdbc;
    private JdbcTemplate materiaisJdbc;
    private TransactionTemplate principalTransaction;
    private MaterialRepository repository;
    private PostgresArmazenamentoArquivo armazenamento;
    private ArmazenamentoImagem armazenamentoImagens;
    private ReconciliacaoArquivosService reconciliacao;
    private ImagemService imagens;
    private MaterialService service;
    private Set<String> constraintsLegadas;

    @BeforeAll
    void aplicarMigracoes() {
        DataSource principalDataSource = criarDataSource(PRINCIPAL_POSTGRES);
        DataSource materiaisDataSource = criarDataSource(MATERIAIS_POSTGRES);
        principalJdbc = new JdbcTemplate(principalDataSource);
        materiaisJdbc = new JdbcTemplate(materiaisDataSource);
        principalTransaction = new TransactionTemplate(
                new DataSourceTransactionManager(principalDataSource));

        flyway(principalDataSource, "classpath:db/migration")
                .target(MigrationVersion.fromVersion("19"))
                .load()
                .migrate();
        Set<String> constraintsV19 = Set.copyOf(principalJdbc.queryForList("""
                SELECT conname
                FROM pg_constraint
                WHERE conrelid = 'material'::regclass
                  AND contype = 'c'
                """, String.class));
        constraintsLegadas = Set.of("ck_material_coerencia", "ck_material_link");
        assertTrue(constraintsV19.containsAll(constraintsLegadas));
        assertTrue(constraintsV19.contains("ck_material_tipo"));
        comAtor(() -> principalJdbc.update("""
                INSERT INTO material (id, titulo, categoria, link, ordem, tipo_conteudo)
                VALUES (?, 'Material legado', 'EBOOK', 'https://exemplo.org/legado', 0, 'LINK')
                """, LEGACY_LINK_ID));

        flyway(principalDataSource, "classpath:db/migration").load().migrate();
        flyway(materiaisDataSource, "classpath:db/migration-materiais").load().migrate();
        assertEquals("https://exemplo.org/legado", principalJdbc.queryForObject(
                "SELECT url FROM material WHERE id = ?", String.class, LEGACY_LINK_ID));
        assertTrue(principalJdbc.queryForObject(
                "SELECT ativo FROM material WHERE id = ?", Boolean.class, LEGACY_LINK_ID));

        MaterialJpaRepository materialJpa = jdbcMaterialAdapter();
        ArquivoJpaRepository arquivoJpa = jdbcArquivoAdapter();
        repository = new MaterialRepository(materialJpa);
        armazenamento = new PostgresArmazenamentoArquivo(arquivoJpa);
        armazenamentoImagens = armazenamentoImagemJdbc();
        reconciliacao = new ReconciliacaoArquivosService(
                repository, arquivoJpa, armazenamento);
        var referenciasImagem = mock(MaterialImagemReferenceJpaRepository.class);
        when(referenciasImagem.existsByPreviewUrl(anyString())).thenAnswer(invocacao ->
                principalJdbc.queryForObject(
                        "select exists(select 1 from material where preview_url = ?)",
                        Boolean.class, invocacao.getArgument(0, String.class)));
        imagens = new ImagemService(armazenamentoImagens,
                new ImagemRepository(mock(UsuarioJpaRepository.class),
                        mock(ProdutoJpaRepository.class), mock(BadgeJpaRepository.class),
                        referenciasImagem),
                "http://localhost:8080");
        service = new MaterialService(
                repository, armazenamento, new ValidadorArquivoMaterial(), reconciliacao, imagens);
    }

    @BeforeEach
    void limparDados() {
        comAtor(() -> principalJdbc.update("DELETE FROM material"));
        materiaisJdbc.update("DELETE FROM arquivo");
        materiaisJdbc.update("DELETE FROM imagem");
    }

    @Test
    void aplicaV19EV20EmSequenciaEAtualizaAsConstraintsLegadas() {
        assertEquals(List.of("19", "20"), principalJdbc.queryForList("""
                SELECT version
                FROM flyway_schema_history
                WHERE version IN ('19', '20')
                ORDER BY installed_rank
                """, String.class));
        assertEquals(Set.of("ck_material_coerencia", "ck_material_link"), constraintsLegadas);

        Set<String> constraintsAtuais = Set.copyOf(principalJdbc.queryForList("""
                SELECT conname
                FROM pg_constraint
                WHERE conrelid = 'material'::regclass
                  AND contype = 'c'
                """, String.class));
        constraintsLegadas.forEach(nome -> assertFalse(constraintsAtuais.contains(nome), nome));
        assertTrue(constraintsAtuais.contains("ck_material_conteudo_arquivo"));
        assertTrue(constraintsAtuais.contains("ck_material_tipo"));

        assertEquals("text", tipoColuna("descricao"));
        assertEquals("text", tipoColuna("url"));
        assertEquals("text", tipoColuna("preview_url"));
        assertEquals("boolean", tipoColuna("ativo"));
        assertEquals("NO", nulabilidadeColuna("ativo"));
        assertEquals("YES", nulabilidadeColuna("descricao"));
        assertEquals("YES", nulabilidadeColuna("url"));
        assertEquals("YES", nulabilidadeColuna("preview_url"));
        assertEquals("YES", nulabilidadeColuna("link"));
        assertTrue(defaultColuna("ativo").contains("true"));
    }

    @Test
    void listaCriaAtualizaBaixaEExcluiOsTresTiposDeMaterial() {
        assertTrue(service.listar().isEmpty());

        var link = comAtor(() -> service.criar(
                dados(TipoConteudo.LINK, "Aula em vídeo", "https://exemplo.org/aula",
                        null, true),
                null));
        byte[] pdfBytes = "%PDF-1.7 conteudo".getBytes();
        var pdf = comAtor(() -> service.criar(
                dados(TipoConteudo.PDF, "Revista", null, "revista.pdf", true),
                new MockMultipartFile("arquivo", "revista.pdf", "application/pdf", pdfBytes)));
        byte[] paginaBytes = "<html><body>Aula</body></html>".getBytes();
        var pagina = comAtor(() -> service.criar(
                dados(TipoConteudo.PAGINA, "Pagina", null, "aula.html", true),
                new MockMultipartFile("arquivo", "aula.html", "text/html", paginaBytes)));

        List<?> listados = service.listar();
        assertEquals(3, listados.size());
        assertNotNull(pdf.tamanhoBytes());
        assertNotNull(pagina.tamanhoBytes());
        assertNull(link.tamanhoBytes());
        UUID pdfArquivoId = repository.buscar(pdf.id()).orElseThrow().arquivoId();
        UUID paginaArquivoId = repository.buscar(pagina.id()).orElseThrow().arquivoId();

        var atualizado = comAtor(() -> service.atualizar(
                link.id(),
                dados(TipoConteudo.LINK, "Aula atualizada", "https://exemplo.org/nova-aula",
                        null, false),
                null));
        assertEquals("Aula atualizada", atualizado.titulo());
        assertFalse(atualizado.ativo());
        assertEquals("https://exemplo.org/nova-aula", repository.buscar(link.id()).orElseThrow().url());

        var download = service.conteudo(pdf.id(), null);
        assertArrayEquals(pdfBytes, download.bytes());
        assertArrayEquals(pdfBytes, armazenamento.ler(pdfArquivoId));

        comAtor(() -> service.excluir(pagina.id()));
        assertTrue(repository.buscar(pagina.id()).isEmpty());
        assertThrows(ArquivoNaoEncontradoException.class,
                () -> armazenamento.ler(paginaArquivoId));
    }

    @Test
    void constraintsRejeitamInconsistenciasParaLinkPdfEPagina() {
        UUID arquivoId = UUID.randomUUID();

        assertViolacao(constraint("LINK", null, null, null));
        assertViolacao(constraint("LINK", "https://exemplo.org", "arquivo.pdf", arquivoId));
        assertViolacao(constraint("PDF", "https://exemplo.org", "arquivo.pdf", arquivoId));
        assertViolacao(constraint("PDF", null, null, arquivoId));
        assertViolacao(constraint("PAGINA", null, null, arquivoId));
    }

    @Test
    void armazenamentoSecundarioRecuperaConteudoEReconciliacaoRemoveOrfaos() {
        byte[] conteudo = {1, 2, 3, 4};
        UUID arquivoId = armazenamento.salvar(TipoConteudo.PDF, conteudo);
        assertArrayEquals(conteudo, armazenamento.ler(arquivoId));

        assertEquals(List.of(arquivoId), reconciliacao.listarOrfaos());
        assertEquals(1, reconciliacao.removerOrfaos());
        assertTrue(reconciliacao.listarOrfaos().isEmpty());
        assertThrows(ArquivoNaoEncontradoException.class, () -> armazenamento.ler(arquivoId));
    }

    @Test
    void previewDeMaterialUsaImagemExistenteELiberaAposAtualizacao() {
        byte[] conteudo = {
                (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A
        };
        String previewUrl = imagens.salvar(
                new MockMultipartFile("arquivo", "preview.png", "image/png", conteudo),
                UUID.randomUUID());
        UUID imagemId = UUID.fromString(previewUrl.substring(previewUrl.lastIndexOf('/') + 1));
        var link = dados(TipoConteudo.LINK, "Aula em vídeo", "https://exemplo.org/aula",
                null, true);
        DadosMaterialRequest comPreview = new DadosMaterialRequest(
                link.titulo(), link.descricao(), link.categoria(), link.tipoConteudo(),
                link.url(), link.nomeArquivo(), previewUrl, link.ordem(), link.ativo());
        var material = comAtor(() -> service.criar(comPreview, null));
        DadosMaterialRequest semPreview = new DadosMaterialRequest(
                link.titulo(), link.descricao(), link.categoria(), link.tipoConteudo(),
                link.url(), link.nomeArquivo(), null, link.ordem(), link.ativo());

        comAtor(() -> service.atualizar(material.id(), semPreview, null));

        assertFalse(armazenamentoImagens.existe(imagemId));
    }

    @Test
    void rejeitaUrlDoArmazenamentoQueNaoExiste() {
        String url = "http://localhost:8080/api/v1/imagens/"
                + UUID.randomUUID();
        DadosMaterialRequest dados = new DadosMaterialRequest(
                "Aula em vídeo", null, CategoriaMaterial.EBOOK, TipoConteudo.LINK,
                "https://exemplo.org/aula", null, url, 0, true);

        assertThrows(ErroApiException.class, () -> service.criar(dados, null));
    }

    private void assertViolacao(Material material) {
        assertThrows(DataIntegrityViolationException.class,
                () -> comAtor(() -> principalJdbc.update("""
                        INSERT INTO material
                            (id, titulo, descricao, categoria, tipo_conteudo, url,
                             nome_arquivo, preview_url, ordem, ativo, arquivo_id)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, material.id(), material.titulo(), material.descricao(),
                        material.categoria().name(), material.tipoConteudo().name(),
                        material.url(), material.nomeArquivo(), material.previewUrl(),
                        material.ordem(), material.ativo(), material.arquivoId())));
    }

    private MaterialJpaRepository jdbcMaterialAdapter() {
        MaterialJpaRepository jpa = mock(MaterialJpaRepository.class);
        when(jpa.findAllByAtivoTrueOrderByOrdemAscTituloAsc()).thenAnswer(ignored ->
                principalJdbc.query("""
                        SELECT id, titulo, descricao, categoria, tipo_conteudo, url,
                               nome_arquivo, preview_url, ordem, ativo, arquivo_id
                        FROM material WHERE ativo = TRUE ORDER BY ordem, titulo
                        """, (rs, row) -> materialEntity(rs)));
        when(jpa.findById(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation ->
                principalJdbc.query("""
                        SELECT id, titulo, descricao, categoria, tipo_conteudo, url,
                               nome_arquivo, preview_url, ordem, ativo, arquivo_id
                        FROM material WHERE id = ?
                        """, (rs, row) -> materialEntity(rs),
                        new Object[] {invocation.getArgument(0)})
                        .stream().findFirst());
        when(jpa.saveAndFlush(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation -> {
            MaterialEntity material = invocation.getArgument(0);
            principalJdbc.update("""
                    INSERT INTO material
                        (id, titulo, descricao, categoria, tipo_conteudo, url,
                         nome_arquivo, preview_url, ordem, ativo, arquivo_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (id) DO UPDATE SET
                        titulo = EXCLUDED.titulo, descricao = EXCLUDED.descricao,
                        categoria = EXCLUDED.categoria, tipo_conteudo = EXCLUDED.tipo_conteudo,
                        url = EXCLUDED.url, nome_arquivo = EXCLUDED.nome_arquivo,
                        preview_url = EXCLUDED.preview_url, ordem = EXCLUDED.ordem,
                        ativo = EXCLUDED.ativo, arquivo_id = EXCLUDED.arquivo_id
                    """, material.getId(), material.getTitulo(), material.getDescricao(),
                    material.getCategoria().name(), material.getTipoConteudo().name(),
                    material.getUrl(), material.getNomeArquivo(), material.getPreviewUrl(),
                    material.getOrdem(), material.isAtivo(), material.getArquivoId());
            return material;
        });
        when(jpa.existsByArquivoId(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation ->
                principalJdbc.queryForObject(
                        "SELECT EXISTS(SELECT 1 FROM material WHERE arquivo_id = ?)",
                        Boolean.class, new Object[] {invocation.getArgument(0)}));
        org.mockito.Mockito.doAnswer(invocation -> {
            principalJdbc.update("DELETE FROM material WHERE id = ?",
                    new Object[] {invocation.getArgument(0)});
            return null;
        }).when(jpa).deleteById(org.mockito.ArgumentMatchers.any());
        return jpa;
    }

    private ArquivoJpaRepository jdbcArquivoAdapter() {
        ArquivoJpaRepository jpa = mock(ArquivoJpaRepository.class);
        when(jpa.saveAndFlush(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation -> {
            ArquivoEntity arquivo = invocation.getArgument(0);
            materiaisJdbc.update("""
                    INSERT INTO arquivo (id, tipo, content_type, conteudo, tamanho_bytes, sha256)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, arquivo.getId(), arquivo.getTipo(), arquivo.getContentType(), arquivo.getConteudo(),
                    arquivo.getTamanhoBytes(), arquivo.getSha256());
            return arquivo;
        });
        when(jpa.findById(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation ->
                materiaisJdbc.query("""
                        SELECT id, tipo, content_type, conteudo, sha256
                        FROM arquivo WHERE id = ?
                        """, (rs, row) -> new ArquivoEntity(
                        rs.getObject("id", UUID.class),
                        TipoConteudo.valueOf(rs.getString("tipo")),
                        rs.getString("content_type"), rs.getBytes("conteudo"),
                        rs.getString("sha256")),
                        new Object[] {invocation.getArgument(0)}).stream().findFirst());
        when(jpa.buscarHash(org.mockito.ArgumentMatchers.any())).thenAnswer(invocation ->
                materiaisJdbc.query("SELECT sha256 FROM arquivo WHERE id = ?",
                        (rs, row) -> rs.getString(1),
                        new Object[] {invocation.getArgument(0)}).stream().findFirst());
        when(jpa.buscarTamanhos(org.mockito.ArgumentMatchers.anyList())).thenAnswer(invocation -> {
            List<UUID> ids = invocation.getArgument(0);
            if (ids.isEmpty()) return List.of();
            String placeholders = String.join(",", java.util.Collections.nCopies(ids.size(), "?"));
            return materiaisJdbc.query("SELECT id, tamanho_bytes FROM arquivo WHERE id IN ("
                    + placeholders + ")", (rs, row) -> {
                        UUID id = rs.getObject("id", UUID.class);
                        long tamanho = rs.getLong("tamanho_bytes");
                        return new ArquivoJpaRepository.TamanhoArquivoProjection() {
                            @Override public UUID getId() { return id; }
                            @Override public long getTamanhoBytes() { return tamanho; }
                        };
                    }, ids.toArray());
        });
        when(jpa.buscarIds()).thenAnswer(ignored ->
                materiaisJdbc.queryForList("SELECT id FROM arquivo", UUID.class));
        org.mockito.Mockito.doAnswer(invocation -> {
            materiaisJdbc.update("DELETE FROM arquivo WHERE id = ?",
                    new Object[] {invocation.getArgument(0)});
            return null;
        }).when(jpa).deleteById(org.mockito.ArgumentMatchers.any());
        return jpa;
    }

    private MaterialEntity materialEntity(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new MaterialEntity(rs.getObject("id", UUID.class), rs.getString("titulo"),
                rs.getString("descricao"), CategoriaMaterial.valueOf(rs.getString("categoria")),
                TipoConteudo.valueOf(rs.getString("tipo_conteudo")), rs.getString("url"),
                rs.getString("nome_arquivo"), rs.getString("preview_url"),
                rs.getInt("ordem"), rs.getBoolean("ativo"), rs.getObject("arquivo_id", UUID.class));
    }

    private ArmazenamentoImagem armazenamentoImagemJdbc() {
        return new ArmazenamentoImagem() {
            @Override
            public void salvar(UUID id, String contentType, byte[] conteudo, UUID enviadoPor) {
                materiaisJdbc.update("""
                        insert into imagem (id, content_type, tamanho_bytes, conteudo, enviado_por)
                        values (?, ?, ?, ?, ?)
                        """, id, contentType, conteudo.length, conteudo, enviadoPor);
            }

            @Override
            public ImagemArmazenada ler(UUID id) {
                return materiaisJdbc.queryForObject("""
                        select content_type, conteudo from imagem where id = ?
                        """, (rs, rowNum) -> new ImagemArmazenada(
                        rs.getString("content_type"), rs.getBytes("conteudo")), id);
            }

            @Override
            public boolean existe(UUID id) {
                return Boolean.TRUE.equals(materiaisJdbc.queryForObject(
                        "select exists(select 1 from imagem where id = ?)",
                        Boolean.class, id));
            }

            @Override
            public void excluir(UUID id) {
                materiaisJdbc.update("delete from imagem where id = ?", id);
            }
        };
    }

    private Material constraint(String tipo, String url, String nomeArquivo, UUID arquivoId) {
        return new Material(UUID.randomUUID(), "Teste", null, CategoriaMaterial.EBOOK,
                TipoConteudo.valueOf(tipo), url, nomeArquivo, null, 0, true, arquivoId);
    }

    private DadosMaterialRequest dados(
            TipoConteudo tipo, String titulo, String url, String nomeArquivo, boolean ativo) {
        return new DadosMaterialRequest(titulo, "Descrição", CategoriaMaterial.EBOOK, tipo,
                url, nomeArquivo, null, 0, ativo);
    }

    private <T> T comAtor(Supplier<T> operacao) {
        return principalTransaction.execute(status -> {
            principalJdbc.queryForObject("SELECT set_config('ebd.ator_id', ?, true)",
                    String.class, "");
            return operacao.get();
        });
    }

    private void comAtor(Runnable operacao) {
        comAtor(() -> {
            operacao.run();
            return null;
        });
    }

    private String tipoColuna(String coluna) {
        return principalJdbc.queryForObject("""
                SELECT data_type
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'material'
                  AND column_name = ?
                """, String.class, coluna);
    }

    private String nulabilidadeColuna(String coluna) {
        return principalJdbc.queryForObject("""
                SELECT is_nullable
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'material'
                  AND column_name = ?
                """, String.class, coluna);
    }

    private String defaultColuna(String coluna) {
        return principalJdbc.queryForObject("""
                SELECT column_default
                FROM information_schema.columns
                WHERE table_schema = current_schema()
                  AND table_name = 'material'
                  AND column_name = ?
                """, String.class, coluna);
    }

    private DataSource criarDataSource(PostgreSQLContainer<?> postgres) {
        DriverManagerDataSource dataSource = new DriverManagerDataSource();
        dataSource.setDriverClassName("org.postgresql.Driver");
        dataSource.setUrl(postgres.getJdbcUrl());
        dataSource.setUsername(postgres.getUsername());
        dataSource.setPassword(postgres.getPassword());
        return dataSource;
    }

    private FluentConfiguration flyway(DataSource dataSource, String location) {
        return Flyway.configure()
                .dataSource(dataSource)
                .locations(location);
    }
}
