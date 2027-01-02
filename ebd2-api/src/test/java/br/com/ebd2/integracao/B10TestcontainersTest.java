package br.com.ebd2.integracao;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.IntFunction;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import javax.imageio.ImageIO;
import jakarta.persistence.EntityManagerFactory;

import br.com.ebd2.Ebd2ApiApplication;
import br.com.ebd2.acesso.service.AuthWriteService;
import br.com.ebd2.badge.repository.BadgeRepository;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.notificacao.service.NotificacaoService;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.orm.jpa.EntityManagerFactoryInfo;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(classes = Ebd2ApiApplication.class)
@Import(B10TestcontainersTest.TestJdbcTemplateConfig.class)
@AutoConfigureMockMvc
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class B10TestcontainersTest {

    @TestConfiguration
    static class TestJdbcTemplateConfig {

        @Bean("jdbcTemplate")
        @Primary
        JdbcTemplate principalJdbcTemplate(@Qualifier("principalDataSource") javax.sql.DataSource dataSource) {
            return new JdbcTemplate(dataSource);
        }

        @Bean("materiaisJdbcTemplate")
        JdbcTemplate materiaisJdbcTemplate(@Qualifier("materiaisDataSource") javax.sql.DataSource dataSource) {
            return new JdbcTemplate(dataSource);
        }
    }

    private static final String PROFESSOR = "professor-b10";
    private static final String PROFESSOR_TEMP_PASSWORD = "SenhaTempB10!2026";
    private static final String STUDENT_TEMP_PASSWORD = "AlunoTempB10!2026";
    private static final String NEW_PASSWORD = "SenhaNovaB10!2026";
    private static final ZoneId RECIFE = ZoneId.of("America/Recife");

    @Container
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @Container
    private static final PostgreSQLContainer<?> MATERIAIS_POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry registry) {
        POSTGRES.start();
        MATERIAIS_POSTGRES.start();
        registry.add("DATABASE_URL", POSTGRES::getJdbcUrl);
        registry.add("DATABASE_USER", POSTGRES::getUsername);
        registry.add("DATABASE_PASSWORD", POSTGRES::getPassword);
        registry.add("MATERIAIS_DATABASE_URL", MATERIAIS_POSTGRES::getJdbcUrl);
        registry.add("MATERIAIS_DATABASE_USER", MATERIAIS_POSTGRES::getUsername);
        registry.add("MATERIAIS_DATABASE_PASSWORD", MATERIAIS_POSTGRES::getPassword);
        registry.add("API_URL_PUBLICA", () -> "http://localhost:8080");
        registry.add("JWT_SECRET", () -> "b10-test-only-secret-with-at-least-32-characters");
        registry.add("PROFESSOR_USERNAME", () -> PROFESSOR);
        registry.add("PROFESSOR_NOME", () -> "Professor de teste B10");
        registry.add("PROFESSOR_SENHA_TEMPORARIA", () -> PROFESSOR_TEMP_PASSWORD);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    @Qualifier("materiaisJdbcTemplate")
    private JdbcTemplate materiaisJdbc;

    @Autowired
    @Qualifier("materiaisDataSource")
    private HikariDataSource materiaisDataSource;

    @Autowired
    private JsonMapper json;

    @Autowired
    private NotificacaoService notificacoes;

    @Autowired
    private ParametroService parametros;

    @Autowired
    private AuthWriteService authWrites;

    @Autowired
    private BadgeRepository badges;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    @Qualifier("materiaisTransactionManager")
    private PlatformTransactionManager materiaisTransactionManager;

    @Autowired
    @Qualifier("principalEntityManagerFactory")
    private EntityManagerFactory principalEntityManagerFactory;

    @Autowired
    @Qualifier("materiaisEntityManagerFactory")
    private EntityManagerFactory materiaisEntityManagerFactory;

    private String professorPassword = PROFESSOR_TEMP_PASSWORD;
    private String professorToken;
    private UUID trimestreId;

    @Test
    void flywaysMantemHistoricosNosBancosCorrespondentes() {
        assertTrue(jdbc.queryForObject(
                "select to_regclass('public.flyway_schema_history') is not null",
                Boolean.class));
        assertTrue(materiaisJdbc.queryForObject(
                "select to_regclass('public.flyway_schema_history') is not null",
                Boolean.class));
        assertFalse(jdbc.getDataSource() == materiaisJdbc.getDataSource());
        assertEquals(2, materiaisDataSource.getMaximumPoolSize());
    }

    @Test
    void entityManagersETransacoesFicamIsoladosPorBanco() {
        assertNotEquals(principalEntityManagerFactory, materiaisEntityManagerFactory);
        assertNotEquals(transactionManager, materiaisTransactionManager);
        assertEquals(jdbc.getDataSource(),
                ((EntityManagerFactoryInfo) principalEntityManagerFactory).getDataSource());
        assertEquals(materiaisJdbc.getDataSource(),
                ((EntityManagerFactoryInfo) materiaisEntityManagerFactory).getDataSource());
    }

    @Test
    void loteDeVersiculosIgnoraReferenciasDuplicadas() throws Exception {
        String referencia = "Referência " + UUID.randomUUID();

        JsonNode resposta = this.resposta(api("POST", "/api/v1/versiculos/lote",
                Map.of("versiculos", List.of(
                        Map.of("referencia", referencia, "texto", "Primeiro texto"),
                        Map.of("referencia", referencia, "texto", "Texto duplicado"))),
                professorToken).andExpect(status().isOk()));

        assertEquals(1, resposta.get("criados").asInt());
        assertEquals(1, jdbc.queryForObject(
                "select count(*) from versiculo where referencia = ?", Integer.class, referencia));
    }

    @Test
    void mensagensSugestaoPersistemEFiltramPeloJpaRepository() throws Exception {
        JsonNode criada = resposta(api("POST", "/api/v1/mensagens-sugestao",
                Map.of("texto", "Sugestão de integração", "caso", "ABAIXO_MEDIA",
                        "criterioGrupo", "PRESENCA", "ativa", true),
                professorToken).andExpect(status().isCreated()));
        String id = criada.get("id").asString();

        JsonNode listagem = resposta(api("GET",
                "/api/v1/mensagens-sugestao?caso=ABAIXO_MEDIA&criterioGrupo=PRESENCA&ativa=true",
                null, professorToken).andExpect(status().isOk()));

        assertEquals(1, listagem.get("totalElements").asInt());
        assertEquals(id, listagem.get("content").get(0).get("id").asString());
    }

    @Test
    void promessaDasEstrelasEstaNoCatalogoComManifestoEPreviewPublicos() throws Exception {
        JsonNode catalogo = resposta(api("GET", "/api/v1/temas", null, null)
                .andExpect(status().isOk()));
        JsonNode tema = null;
        for (JsonNode item : catalogo) {
            if ("Promessa das Estrelas".equals(item.get("nome").asString())) {
                tema = item;
                break;
            }
        }

        assertNotNull(tema);
        assertEquals(10, tema.get("precoDracmas").asInt());
        assertEquals("promessa_estrelas", tema.get("chave").asString());
        assertEquals("/themes/promessa_estrelas/preview.jpg",
                tema.get("imagemPreviewUrl").asString());

        JsonNode manifesto = resposta(api("GET", tema.get("manifestoUrl").asString(), null, null)
                .andExpect(status().isOk()));
        assertEquals("promessa_estrelas", manifesto.get("id").asString());
        assertEquals("Promessa das Estrelas", manifesto.get("nome").asString());

        var preview = mockMvc.perform(get("/themes/promessa_estrelas/preview.jpg"))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        assertEquals("image/jpeg", preview.getContentType());
        assertTrue(preview.getContentAsByteArray().length > 1000);
    }

    @Test
    void imagemEnviadaPorProfessorPodeSerBaixadaSemTokenEAlunoNaoPodeEnviar() throws Exception {
        byte[] png = pngValido();
        MockMultipartFile arquivo = new MockMultipartFile(
                "arquivo", "imagem.exe", "application/octet-stream", png);
        JsonNode respostaUpload = json.readTree(mockMvc.perform(
                multipart("/api/v1/imagens")
                        .file(arquivo)
                        .header("Authorization", "Bearer " + professorToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        String url = respostaUpload.get("url").asString();
        assertTrue(url.startsWith("http://localhost:8080/api/v1/imagens/"));

        var respostaDownload = mockMvc.perform(get(URI.create(url).getPath()))
                .andExpect(status().isOk())
                .andReturn().getResponse();
        assertEquals("image/png", respostaDownload.getContentType());
        assertEquals("nosniff", respostaDownload.getHeader("X-Content-Type-Options"));
        assertTrue(respostaDownload.getHeader("Cache-Control").contains("immutable"));
        assertArrayEquals(png, respostaDownload.getContentAsByteArray());

        UUID aluno = criarAluno();
        String tokenAluno = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        MockMultipartFile imagemJpgFalsa = new MockMultipartFile(
                "file", "arquivo.jpg", "image/jpeg",
                new byte[] {'M', 'Z', 0, 0, 'P', 'E', 0, 0});
        mockMvc.perform(multipart("/api/v1/imagens")
                .file(imagemJpgFalsa)
                .header("Authorization", "Bearer " + tokenAluno))
                .andExpect(status().isForbidden());

        JsonNode erroImagem = json.readTree(mockMvc.perform(
                multipart("/api/v1/imagens")
                        .file(imagemJpgFalsa)
                        .header("Authorization", "Bearer " + professorToken))
                .andExpect(status().isUnsupportedMediaType())
                .andReturn().getResponse().getContentAsString());
        assertEquals("IMAGEM_INVALIDA", erroImagem.get("codigo").asString());
    }

    @Test
    void usuarioPodeAtualizarEExcluirSuaFotoEImagensAntigasSaoLiberadas() throws Exception {
        UUID aluno = criarAluno();
        String tokenAluno = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        String fotoUrl = null;
        byte[] png = pngValido();

        JsonNode erroPatch = resposta(api("PATCH", "/api/v1/me",
                Map.of("fotoUrl", "https://cdn.exemplo.org/foto.png"), tokenAluno)
                .andExpect(status().isForbidden()));
        assertEquals("SEM_PERMISSAO", erroPatch.get("codigo").asString());

        for (int envio = 0; envio < 3; envio++) {
            MockMultipartFile arquivo = new MockMultipartFile(
                    "arquivo", "foto.png", "image/png", png);
            JsonNode respostaFoto = json.readTree(mockMvc.perform(
                    multipart("/api/v1/me/foto").file(arquivo)
                            .with(request -> {
                                request.setMethod("PUT");
                                return request;
                            })
                            .header("Authorization", "Bearer " + tokenAluno))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString());
            String novaFotoUrl = respostaFoto.get("fotoUrl").asString();
            assertNotEquals(fotoUrl, novaFotoUrl);
            fotoUrl = novaFotoUrl;
        }
        String fotoFinal = fotoUrl;

        assertEquals(1, materiaisJdbc.queryForObject(
                "select count(*) from imagem where enviado_por = ?", Integer.class, aluno));
        JsonNode me = resposta(api("GET", "/api/v1/me", null, tokenAluno)
                .andExpect(status().isOk()));
        assertEquals(fotoFinal, me.get("fotoUrl").asString());
        JsonNode perfil = resposta(api("GET", "/api/v1/perfis/" + aluno, null, tokenAluno)
                .andExpect(status().isOk()));
        assertEquals(fotoFinal, perfil.get("fotoUrl").asString());
        JsonNode ranking = resposta(api("GET", "/api/v1/rankings/dracmas", null, null)
                .andExpect(status().isOk()));
        boolean fotoNoRanking = false;
        for (JsonNode item : ranking.get("itens")) {
            if (aluno.toString().equals(item.get("alunoId").asString())
                    && fotoFinal.equals(item.get("fotoUrl").asString())) {
                fotoNoRanking = true;
                break;
            }
        }
        assertTrue(fotoNoRanking);

        api("DELETE", "/api/v1/me/foto", null, tokenAluno).andExpect(status().isNoContent());
        assertEquals(0, materiaisJdbc.queryForObject(
                "select count(*) from imagem where enviado_por = ?", Integer.class, aluno));
        JsonNode meSemFoto = resposta(api("GET", "/api/v1/me", null, tokenAluno)
                .andExpect(status().isOk()));
        assertTrue(meSemFoto.get("fotoUrl").isNull());

        MockMultipartFile fotoParaModeracao = new MockMultipartFile(
                "arquivo", "foto.png", "image/png", png);
        mockMvc.perform(multipart("/api/v1/me/foto").file(fotoParaModeracao)
                .with(request -> {
                    request.setMethod("PUT");
                    return request;
                })
                .header("Authorization", "Bearer " + tokenAluno))
                .andExpect(status().isOk());
        assertEquals(1, materiaisJdbc.queryForObject(
                "select count(*) from imagem where enviado_por = ?", Integer.class, aluno));
        api("DELETE", "/api/v1/alunos/" + aluno + "/foto", null, professorToken)
                .andExpect(status().isNoContent());
        assertEquals(0, materiaisJdbc.queryForObject(
                "select count(*) from imagem where enviado_por = ?", Integer.class, aluno));
    }

    @Test
    void professorDefineFotoDoAlunoPorUrlOuUploadComAuditoria() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        String urlExterna = "https://cdn.exemplo.org/foto-inicial.png";

        JsonNode fotoPorUrl = resposta(api("PUT", "/api/v1/alunos/" + aluno + "/foto",
                Map.of("fotoUrl", urlExterna), professorToken).andExpect(status().isOk()));
        assertEquals(urlExterna, fotoPorUrl.get("fotoUrl").asString());

        MockMultipartFile arquivo = new MockMultipartFile(
                "arquivo", "foto.png", "image/png", pngValido());
        JsonNode fotoPorUpload = json.readTree(mockMvc.perform(
                multipart("/api/v1/alunos/" + aluno + "/foto")
                        .file(arquivo)
                        .with(request -> {
                            request.setMethod("PUT");
                            return request;
                        })
                        .header("Authorization", "Bearer " + professorToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String fotoUrl = fotoPorUpload.get("fotoUrl").asString();
        UUID imagemId = UUID.fromString(fotoUrl.substring(fotoUrl.lastIndexOf('/') + 1));

        JsonNode alunoDetalhe = resposta(api("GET", "/api/v1/alunos/" + aluno,
                null, professorToken).andExpect(status().isOk()));
        assertEquals(fotoUrl, alunoDetalhe.get("fotoUrl").asString());
        JsonNode alunos = resposta(api("GET", "/api/v1/alunos?size=100",
                null, professorToken).andExpect(status().isOk()));
        boolean fotoNaLista = false;
        for (JsonNode item : alunos.get("content")) {
            if (aluno.toString().equals(item.get("id").asString())
                    && fotoUrl.equals(item.get("fotoUrl").asString())) {
                fotoNaLista = true;
                break;
            }
        }
        assertTrue(fotoNaLista);

        UUID professorId = jdbc.queryForObject(
                "select id from usuario where nome_usuario = ?", UUID.class, PROFESSOR);
        assertTrue(jdbc.queryForObject("""
                select exists (
                    select 1 from log_auditoria
                     where ator_id = ? and entidade = 'usuario' and entidade_id = ?
                       and dados_depois ->> 'foto_caminho' = ?
                )
                """, Boolean.class, professorId, aluno, fotoUrl));

        api("PUT", "/api/v1/alunos/" + aluno + "/foto",
                Map.of("fotoUrl", "https://cdn.exemplo.org/foto-final.png"), professorToken)
                .andExpect(status().isOk());
        assertEquals(0, materiaisJdbc.queryForObject(
                "select count(*) from imagem where id = ?", Integer.class, imagemId));

        api("PUT", "/api/v1/alunos/" + aluno + "/foto",
                Map.of("fotoUrl", urlExterna), alunoToken).andExpect(status().isForbidden());
        UUID professorComoAlunoId = jdbc.queryForObject(
                "select id from usuario where nome_usuario = ?", UUID.class, PROFESSOR);
        api("PUT", "/api/v1/alunos/" + professorComoAlunoId + "/foto",
                Map.of("fotoUrl", urlExterna), professorToken).andExpect(status().isNotFound());
    }

    @Test
    void produtosAceitamUrlInternaOuExternaESoLiberamImagemSemReferencias() throws Exception {
        JsonNode respostaUpload = json.readTree(mockMvc.perform(
                multipart("/api/v1/imagens")
                        .file(new MockMultipartFile(
                                "arquivo", "produto.png", "image/png", pngValido()))
                        .header("Authorization", "Bearer " + professorToken))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString());
        String imagemUrl = respostaUpload.get("url").asString();
        UUID imagemId = UUID.fromString(imagemUrl.substring(imagemUrl.lastIndexOf('/') + 1));

        JsonNode primeiro = resposta(api("POST", "/api/v1/produtos",
                corpoProduto("Imagem compartilhada A", imagemUrl), professorToken)
                .andExpect(status().isCreated()));
        JsonNode segundo = resposta(api("POST", "/api/v1/produtos",
                corpoProduto("Imagem compartilhada B", imagemUrl), professorToken)
                .andExpect(status().isCreated()));

        api("PUT", "/api/v1/produtos/" + primeiro.get("id").asString(),
                corpoAtualizarProduto("Imagem compartilhada A", null), professorToken)
                .andExpect(status().isOk());
        assertTrue(materiaisJdbc.queryForObject(
                "select exists(select 1 from imagem where id = ?)", Boolean.class, imagemId));

        api("PUT", "/api/v1/produtos/" + segundo.get("id").asString(),
                corpoAtualizarProduto("Imagem compartilhada B", "https://cdn.exemplo.org/final.png"),
                professorToken).andExpect(status().isOk());
        assertFalse(materiaisJdbc.queryForObject(
                "select exists(select 1 from imagem where id = ?)", Boolean.class, imagemId));

        api("POST", "/api/v1/produtos",
                corpoProduto("Imagem HTTPS externa", "https://cdn.exemplo.org/externa.png"),
                professorToken).andExpect(status().isCreated());

        JsonNode erroUrlHttp = respostaComStatus(api("POST", "/api/v1/produtos",
                corpoProduto("Imagem HTTP recusada", "http://cdn.exemplo.org/insegura.png"),
                professorToken), 400);
        assertEquals("VALIDACAO", erroUrlHttp.get("codigo").asString());
    }

    @BeforeEach
    void prepararProfessorETrimestre() throws Exception {
        professorToken = autenticarProfessor();
        trimestreId = trimestreAtual();
    }

    @Test
    void acessoLojaAtualizaPresencaCancelamentoESemRegistro() throws Exception {
        UUID alunoPresente = criarAluno();
        UUID alunoSemRegistro = criarAluno();
        String tokenPresente = autenticarAluno(alunoPresente, STUDENT_TEMP_PASSWORD);

        LocalDate hoje = LocalDate.now(RECIFE);
        LocalDate domingo = hoje.minusDays(hoje.getDayOfWeek().getValue() % 7);
        LocalDate terca = domingo.plusDays(2);
        garantirAulaDaSemana("EBD", domingo);
        garantirAulaDaSemana("DOUTRINA", terca);
        List<java.util.Map.Entry<UUID, String>> aulasSemana = aulasAtivasLoja(domingo);
        for (var aula : aulasSemana) {
            registrarPresenca(aula.getKey(), alunoPresente,
                    "EBD".equals(aula.getValue()) ? "P" : "FJ");
        }

        JsonNode liberado = resposta(api("GET", "/api/v1/alunos/" + alunoPresente + "/acesso-loja",
                null, tokenPresente).andExpect(status().isOk()));
        assertTrue(liberado.get("podeComprar").asBoolean());
        assertTrue(liberado.get("motivo").isNull());

        JsonNode semRegistro = resposta(api("GET", "/api/v1/alunos/" + alunoSemRegistro + "/acesso-loja",
                null, professorToken).andExpect(status().isOk()));
        assertFalse(semRegistro.get("podeComprar").asBoolean());
        assertEquals("FALTA_EBD", semRegistro.get("motivo").asString());

        for (var aula : aulasSemana) {
            if ("EBD".equals(aula.getValue())) {
                api("POST", "/api/v1/aulas/" + aula.getKey() + "/cancelar", null, professorToken)
                        .andExpect(status().isNoContent());
            }
        }
        JsonNode cancelada = resposta(api("GET", "/api/v1/alunos/" + alunoPresente + "/acesso-loja",
                null, tokenPresente).andExpect(status().isOk()));
        assertFalse(cancelada.get("podeComprar").asBoolean());
        assertEquals("SEM_EBD_NA_SEMANA", cancelada.get("motivo").asString());
    }

    @Test
    void compraMistaCriaPedidosSeparadosDebitaEAplicaDigital() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 10);
        liberarAcessoLoja(aluno);
        int saldoAntes = saldo(aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        UUID fisico = criarProduto("Produto físico teste", "FISICO", 6);
        UUID digital = criarProduto("Background grátis teste", "DIGITAL", 0);

        JsonNode compra = resposta(api("POST", "/api/v1/pedidos",
                Map.of("itens", List.of(
                        Map.of("produtoId", fisico.toString(), "quantidade", 1),
                        Map.of("produtoId", digital.toString(), "quantidade", 1))),
                alunoToken).andExpect(status().isCreated()));

        JsonNode pedidos = compra.get("pedidos");
        assertEquals(2, pedidos.size());
        JsonNode pedidoFisico = pedidos.get(0);
        JsonNode pedidoDigital = pedidos.get(1);
        assertEquals("FISICO", pedidoFisico.get("tipo").asString());
        assertEquals("FEITO", pedidoFisico.get("status").asString());
        assertEquals(6, pedidoFisico.get("totalDoPedido").asInt());
        assertEquals(fisico.toString(),
                pedidoFisico.get("itens").get(0).get("produto").get("id").asString());
        assertEquals(aluno.toString(), pedidoFisico.get("aluno").get("id").asString());
        assertEquals("FEITO", pedidoFisico.get("historico").get(0).get("status").asString());
        assertEquals("DIGITAL", pedidoDigital.get("tipo").asString());
        assertEquals("CONCLUIDO", pedidoDigital.get("status").asString());
        assertEquals(0, pedidoDigital.get("totalDoPedido").asInt());
        assertEquals(saldoAntes - 6, compra.get("saldoApos").asInt());
        assertEquals(digital, jdbc.queryForObject(
                "select background_produto_id from usuario where id = ?", UUID.class, aluno));
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from lancamento_dracma
                 where aluno_id = ? and origem = 'COMPRA'
                """, Integer.class, aluno));
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from notificacao
                 where tipo = 'PEDIDO' and referencia_id = ?
                """, Integer.class, UUID.fromString(pedidoFisico.get("id").asString())));
    }

    @Test
    void uiKitCompraDebitaGeraInventarioAtivaDesativaEProtegeAdministracao() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 50);
        liberarAcessoLoja(aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        UUID tema = criarTema("Tema Cyber " + UUID.randomUUID(), "cyber_" + UUID.randomUUID().toString()
                .replace("-", ""), 20);
        int saldoAntes = saldo(aluno);

        JsonNode manifesto = resposta(api("GET", "/api/v1/temas/" + tema + "/manifest",
                null, null).andExpect(status().isOk()));
        assertEquals(1, manifesto.get("versao").asInt());
        assertTrue(resposta(api("GET", "/api/v1/temas", null, null)
                .andExpect(status().isOk())).toString().contains(tema.toString()));

        JsonNode adquirido = resposta(api("POST", "/api/v1/temas/" + tema + "/comprar",
                null, alunoToken).andExpect(status().isCreated()));
        assertEquals(tema.toString(), adquirido.get("tema").get("id").asString());
        assertFalse(adquirido.get("ativo").asBoolean());
        assertEquals(saldoAntes - 20, saldo(aluno));
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from tema_ui_kit_inventario where aluno_id = ? and tema_id = ?
                """, Integer.class, aluno, tema));
        JsonNode meusTemas = resposta(api("GET", "/api/v1/alunos/meus-temas",
                null, alunoToken).andExpect(status().isOk()));
        assertEquals(1, meusTemas.size());
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from lancamento_dracma
                 where aluno_id = ? and origem = 'COMPRA' and valor = -20
                """, Integer.class, aluno));
        assertTrue(jdbc.queryForObject(
                "select background_produto_id from usuario where id = ?", UUID.class, aluno) == null);

        JsonNode duplicada = resposta(api("POST", "/api/v1/temas/" + tema + "/comprar",
                null, alunoToken).andExpect(status().isConflict()));
        assertEquals("PRODUTO_DIGITAL_JA_ADQUIRIDO", duplicada.get("codigo").asString());
        assertEquals(1, jdbc.queryForObject(
                "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));

        resposta(api("PUT", "/api/v1/alunos/tema-ativo", Map.of("temaId", tema), alunoToken)
                .andExpect(status().isOk()));
        assertEquals(tema.toString(), resposta(api("GET", "/api/v1/alunos/tema-ativo",
                null, alunoToken).andExpect(status().isOk())).get("tema").get("id").asString());
        assertEquals(1, jdbc.queryForObject(
                "select count(*) from tema_ui_kit_ativo where aluno_id = ?", Integer.class, aluno));

        UUID naoAdquirido = criarTema("Tema não adquirido " + UUID.randomUUID(),
                "nao_adquirido_" + UUID.randomUUID().toString().replace("-", ""), 0);
        JsonNode proibido = resposta(api("PUT", "/api/v1/alunos/tema-ativo",
                Map.of("temaId", naoAdquirido), alunoToken).andExpect(status().isNotFound()));
        assertEquals("NAO_ENCONTRADO", proibido.get("codigo").asString());
        api("DELETE", "/api/v1/alunos/tema-ativo", null, alunoToken)
                .andExpect(status().isNoContent());
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from tema_ui_kit_ativo where aluno_id = ?", Integer.class, aluno));

        api("POST", "/api/v1/temas", corpoTema("Tema não autorizado", "nao_autorizado", 0),
                alunoToken).andExpect(status().isForbidden());
    }

    @Test
    void manifestoInvalidoTemaDespublicadoESaldoInsuficienteSaoRejeitados() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        Map<String, Object> manifestoInvalido = new java.util.HashMap<>(manifestoTema("invalido", "Inválido"));
        manifestoInvalido.put("cores", Map.of("light", Map.of("primary", "red")));
        Map<String, Object> corpoInvalido = corpoTema("Tema inválido", "invalido", 1);
        corpoInvalido.put("manifesto", manifestoInvalido);
        JsonNode erroManifesto = resposta(api("POST", "/api/v1/temas", corpoInvalido, professorToken)
                .andExpect(status().isBadRequest()));
        assertEquals("MANIFESTO_INVALIDO", erroManifesto.get("codigo").asString());

        UUID tema = criarTema("Tema indisponível " + UUID.randomUUID(),
                "indisponivel_" + UUID.randomUUID().toString().replace("-", ""), 10);
        String slugV2 = "indisponivel_v2_" + UUID.randomUUID().toString().replace("-", "");
        Map<String, Object> atualizar = corpoTema(
                "Tema indisponível atualizado", slugV2, 10);
        atualizar.put("publicado", false);
        atualizar.put("manifesto", manifestoTema(slugV2, "Tema indisponível atualizado", 2));
        api("PUT", "/api/v1/temas/" + tema, atualizar, professorToken)
                .andExpect(status().isOk());
        api("GET", "/api/v1/temas/" + tema, null, null).andExpect(status().isNotFound());
        api("POST", "/api/v1/temas/" + tema + "/comprar", null, alunoToken)
                .andExpect(status().isNotFound());
        assertTrue(resposta(api("GET", "/api/v1/temas?incluirNaoPublicados=true",
                null, professorToken).andExpect(status().isOk())).toString().contains(tema.toString()));

        UUID temaCaro = criarTema("Tema caro " + UUID.randomUUID(),
                "caro_" + UUID.randomUUID().toString().replace("-", ""), 100);
        liberarAcessoLoja(aluno);
        JsonNode saldoInsuficiente = resposta(api("POST", "/api/v1/temas/" + temaCaro + "/comprar",
                null, alunoToken).andExpect(status().isConflict()));
        assertEquals("SALDO_INSUFICIENTE", saldoInsuficiente.get("codigo").asString());
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from tema_ui_kit_inventario where aluno_id = ?", Integer.class, aluno));
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));
    }

    @Test
    void comprasConcorrentesDoMesmoUiKitCriamUmaUnicaAquisicao() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 20);
        liberarAcessoLoja(aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        int saldoAntes = saldo(aluno);
        UUID tema = criarTema("Tema concorrente " + UUID.randomUUID(),
                "concorrente_" + UUID.randomUUID().toString().replace("-", ""), 11);
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> primeira = executor.submit(() -> postarCompraTema(inicio, tema, alunoToken));
            Future<Integer> segunda = executor.submit(() -> postarCompraTema(inicio, tema, alunoToken));
            inicio.countDown();
            List<Integer> status = List.of(
                    primeira.get(30, TimeUnit.SECONDS),
                    segunda.get(30, TimeUnit.SECONDS));

            assertEquals(1, status.stream().filter(codigo -> codigo == 201).count());
            assertEquals(1, status.stream().filter(codigo -> codigo == 409).count());
            assertEquals(1, jdbc.queryForObject(
                    "select count(*) from tema_ui_kit_inventario where aluno_id = ? and tema_id = ?",
                    Integer.class, aluno, tema));
            assertEquals(saldoAntes - 11, saldo(aluno));
            assertEquals(1, jdbc.queryForObject(
                    "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from lancamento_dracma
                     where aluno_id = ? and origem = 'COMPRA' and valor = -11
                    """, Integer.class, aluno));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void produtoGratuitoNaoExigeAcessoNemSaldoNemCriaDebito() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        UUID digital = criarProduto("Background gratuito", "DIGITAL", 0);

        JsonNode compra = resposta(api("POST", "/api/v1/pedidos",
                Map.of("itens", List.of(Map.of("produtoId", digital.toString(), "quantidade", 1))),
                alunoToken).andExpect(status().isCreated()));

        assertEquals(0, compra.get("saldoApos").asInt());
        assertEquals("CONCLUIDO", compra.get("pedidos").get(0).get("status").asString());
        assertEquals(0, jdbc.queryForObject("""
                select count(*) from lancamento_dracma
                 where pedido_id = ? and origem = 'COMPRA'
                """, Integer.class, UUID.fromString(
                        compra.get("pedidos").get(0).get("id").asString())));
        assertEquals(digital, jdbc.queryForObject(
                "select background_produto_id from usuario where id = ?", UUID.class, aluno));
    }

    @Test
    void lojaBloqueadaNaoGravaPedidoNemDebito() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        UUID fisico = criarProduto("Produto loja bloqueada", "FISICO", 4);
        int pedidosAntes = jdbc.queryForObject(
                "select count(*) from pedido where usuario_id = ?", Integer.class, aluno);

        JsonNode erro = resposta(api("POST", "/api/v1/pedidos",
                Map.of("itens", List.of(Map.of("produtoId", fisico.toString(), "quantidade", 1))),
                alunoToken).andExpect(status().isConflict()));

        assertEquals("LOJA_BLOQUEADA", erro.get("codigo").asString());
        assertFalse(erro.get("detalhes").get("motivo").isNull());
        assertEquals(pedidosAntes, jdbc.queryForObject(
                "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));
        assertEquals(0, saldo(aluno));
    }

    @Test
    void saldoInsuficienteNaoGravaPedidoNemDebito() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 2);
        liberarAcessoLoja(aluno);
        int saldoAntes = saldo(aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        UUID fisico = criarProduto("Produto saldo insuficiente", "FISICO", 100);

        JsonNode erro = resposta(api("POST", "/api/v1/pedidos",
                Map.of("itens", List.of(Map.of("produtoId", fisico.toString(), "quantidade", 1))),
                alunoToken).andExpect(status().isConflict()));

        assertEquals("SALDO_INSUFICIENTE", erro.get("codigo").asString());
        assertEquals(100 - saldoAntes, erro.get("detalhes").get("faltam").asInt());
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));
        assertEquals(saldoAntes, saldo(aluno));
    }

    @Test
    void trimestreEncerradoImpedeCompraSemGravarPedido() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        UUID fisico = criarProduto("Produto trimestre encerrado", "FISICO", 3);
        jdbc.update("update periodo set encerrado_em = current_timestamp where id = ?", trimestreId);

        JsonNode erro;
        try {
            erro = resposta(api("POST", "/api/v1/pedidos",
                    Map.of("itens", List.of(Map.of("produtoId", fisico.toString(), "quantidade", 1))),
                    alunoToken).andExpect(status().isConflict()));
        } finally {
            jdbc.update("update periodo set encerrado_em = null where id = ?", trimestreId);
        }

        assertEquals("PERIODO_ENCERRADO", erro.get("codigo").asString());
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));
    }

    @Test
    void comprasSimultaneasNaoDeixamSaldoNegativo() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 10);
        liberarAcessoLoja(aluno);
        int saldoAntes = saldo(aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        int preco = saldoAntes / 2 + 1;
        UUID fisico = criarProduto("Produto concorrência", "FISICO", preco);
        Map<String, Object> corpo = Map.of("itens",
                List.of(Map.of("produtoId", fisico.toString(), "quantidade", 1)));
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Integer> primeira = executor.submit(() -> postarCompra(inicio, corpo, alunoToken));
            Future<Integer> segunda = executor.submit(() -> postarCompra(inicio, corpo, alunoToken));
            inicio.countDown();
            List<Integer> status = List.of(
                    primeira.get(30, TimeUnit.SECONDS),
                    segunda.get(30, TimeUnit.SECONDS));

            assertEquals(1, status.stream().filter(codigo -> codigo == 201).count());
            assertEquals(1, status.stream().filter(codigo -> codigo == 409).count());
            assertEquals(saldoAntes - preco, saldo(aluno));
            assertEquals(1, jdbc.queryForObject(
                    "select count(*) from pedido where usuario_id = ?", Integer.class, aluno));
        } finally {
            executor.shutdownNow();
        }
    }

    private int postarCompra(CountDownLatch inicio, Map<String, Object> corpo, String token)
            throws Exception {
        inicio.await();
        return api("POST", "/api/v1/pedidos", corpo, token).andReturn().getResponse().getStatus();
    }

    private int postarCompraTema(CountDownLatch inicio, UUID tema, String token) throws Exception {
        inicio.await();
        return api("POST", "/api/v1/temas/" + tema + "/comprar", null, token)
                .andReturn().getResponse().getStatus();
    }

    private void liberarAcessoLoja(UUID aluno) throws Exception {
        LocalDate hoje = LocalDate.now(RECIFE);
        LocalDate domingo = hoje.minusDays(hoje.getDayOfWeek().getValue() % 7);
        garantirAulaDaSemana("EBD", domingo);
        garantirAulaDaSemana("DOUTRINA", domingo.plusDays(2));
        for (var aula : aulasAtivasLoja(domingo)) {
            registrarPresenca(aula.getKey(), aluno,
                    "EBD".equals(aula.getValue()) ? "P" : "FJ");
        }
    }

    private List<Map.Entry<UUID, String>> aulasAtivasLoja(LocalDate domingo) {
        return jdbc.query("""
                select id, tipo from aula
                 where semana_inicio = ? and tipo in ('EBD', 'DOUTRINA') and status = 'ATIVA'
                 order by tipo, data, id
                """, (rs, rowNum) -> Map.entry(
                rs.getObject("id", UUID.class), rs.getString("tipo")), domingo);
    }

    private Map<String, Object> corpoProduto(String nome, String imagemUrl) {
        Map<String, Object> corpo = new java.util.HashMap<>();
        corpo.put("nome", nome + " " + UUID.randomUUID().toString().substring(0, 8));
        corpo.put("tipo", "FISICO");
        corpo.put("precoDracmas", 0);
        corpo.put("imagemUrl", imagemUrl);
        return corpo;
    }

    private Map<String, Object> corpoAtualizarProduto(String nome, String imagemUrl) {
        Map<String, Object> corpo = new java.util.HashMap<>();
        corpo.put("nome", nome);
        corpo.put("precoDracmas", 0);
        corpo.put("imagemUrl", imagemUrl);
        corpo.put("ativo", true);
        return corpo;
    }

    private UUID criarProduto(String nome, String tipo, int preco) throws Exception {
        Map<String, Object> corpo = new java.util.HashMap<>();
        corpo.put("nome", nome + " " + UUID.randomUUID().toString().substring(0, 8));
        corpo.put("tipo", tipo);
        corpo.put("precoDracmas", preco);
        if ("DIGITAL".equals(tipo)) {
            corpo.put("imagemUrl", "https://example.test/background.png");
        }
        JsonNode produto = resposta(api("POST", "/api/v1/produtos", corpo, professorToken)
                .andExpect(status().isCreated()));
        return UUID.fromString(produto.get("id").asString());
    }

    private UUID criarTema(String nome, String slug, int preco) throws Exception {
        JsonNode tema = resposta(api("POST", "/api/v1/temas",
                corpoTema(nome, slug, preco), professorToken).andExpect(status().isCreated()));
        return UUID.fromString(tema.get("id").asString());
    }

    private Map<String, Object> corpoTema(String nome, String slug, int preco) {
        return new java.util.HashMap<>(Map.of(
                "nome", nome,
                "descricao", "Tema de teste de integração",
                "precoDracmas", preco,
                "imagemPreviewUrl", "https://example.test/preview.webp",
                "manifesto", manifestoTema(slug, nome)));
    }

    private Map<String, Object> manifestoTema(String slug, String nome) {
        return manifestoTema(slug, nome, 1);
    }

    private Map<String, Object> manifestoTema(String slug, String nome, int versao) {
        Map<String, Object> paleta = Map.of(
                "primary", "#7545D6",
                "background", "#F5F0FF",
                "surface", "#FFFFFF",
                "text", "#24163D");
        return Map.of(
                "id", slug,
                "nome", nome,
                "versao", versao,
                "cores", Map.of("light", paleta, "dark", Map.of(
                        "primary", "#B58AFF",
                        "background", "#100B1B",
                        "surface", "#211631",
                        "text", "#F5EDFF")),
                "assets", Map.of(
                        "wallpaper", "/themes/test/wallpaper.webp",
                        "rankingBackground", "/themes/test/ranking.webp",
                        "avatarFrame", "/themes/test/avatar-frame.webp",
                        "rankingFrame", "/themes/test/ranking-frame.webp",
                        "loginBackground", "/themes/test/login.webp"));
    }

    @Test
    void saldoNaoFicaNegativoQuandoRemocaoExcedeSaldo() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 3);

        JsonNode erro = resposta(api("POST", "/api/v1/alunos/" + aluno + "/remocoes",
                Map.of("valor", 4, "motivo", "Teste B10"), professorToken)
                .andExpect(status().isConflict()));

        assertEquals("SALDO_INSUFICIENTE", erro.get("codigo").asString());
        assertEquals(3, saldo(aluno));
        assertEquals(0, jdbc.queryForObject("""
                select count(*) from lancamento_dracma
                 where aluno_id = ? and origem = 'AJUSTE'
                """, Integer.class, aluno));
    }

    @Test
    void alternarPresencaReverteERestabeleceDracmasECriterios() throws Exception {
        UUID aluno = criarAluno();
        UUID aula = criarAula();
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from frequencia where aula_id = ? and aluno_id = ?",
                Integer.class, aula, aluno));
        registrarPresenca(aula, aluno, "P");
        String criterio = criterioRegular();
        lancarCriterio(aula, aluno, criterio);

        long creditosOriginais = totalCriterios(aula, aluno);
        registrarPresenca(aula, aluno, "F");
        assertEquals(0, totalCriterios(aula, aluno));
        assertEquals(0, pontos(aula, aluno));

        registrarPresenca(aula, aluno, "P");
        assertEquals(creditosOriginais, totalCriterios(aula, aluno));
        assertEquals(creditosOriginais, pontos(aula, aluno));
    }

    @Test
    void loteDeCriteriosGeraUmaNotificacaoPorAlunoEFrequenciaRepetidaNaoDuplica() throws Exception {
        UUID aluno1 = criarAluno();
        UUID aluno2 = criarAluno();
        UUID aula = criarAula();

        api("PUT", "/api/v1/aulas/" + aula + "/frequencias",
                Map.of("itens", List.of(
                        Map.of("alunoId", aluno1.toString(), "situacao", "P"),
                        Map.of("alunoId", aluno2.toString(), "situacao", "P"))),
                professorToken).andExpect(status().isNoContent());
        jdbc.update("""
                delete from notificacao
                 where referencia_tipo = 'DRACMAS' and referencia_id = ?
                """, aula);

        List<String> codigos = jdbc.query("""
                select codigo from criterio
                 where ativo = true and codigo <> 'PRESENCA'
                   and codigo not like 'PONTUALIDADE_%'
                 order by codigo
                 limit 3
                """, (rs, rowNum) -> rs.getString("codigo"));
        assertEquals(3, codigos.size());

        api("POST", "/api/v1/aulas/" + aula + "/criterios",
                Map.of("lancamentos", List.of(
                        Map.of("alunoId", aluno1.toString(), "criterio", codigos.get(0)),
                        Map.of("alunoId", aluno1.toString(), "criterio", codigos.get(1)),
                        Map.of("alunoId", aluno2.toString(), "criterio", codigos.get(2)))),
                professorToken).andExpect(status().isNoContent());

        assertEquals(2, jdbc.queryForObject("""
                select count(*) from notificacao
                 where tipo = 'DRACMAS' and referencia_tipo = 'DRACMAS'
                   and referencia_id = ?
                """, Integer.class, aula));
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and tipo = 'DRACMAS'
                   and referencia_tipo = 'DRACMAS' and referencia_id = ?
                """, Integer.class, aluno1, aula));
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and tipo = 'DRACMAS'
                   and referencia_tipo = 'DRACMAS' and referencia_id = ?
                """, Integer.class, aluno2, aula));

        api("PUT", "/api/v1/aulas/" + aula + "/frequencias",
                Map.of("itens", List.of(
                        Map.of("alunoId", aluno1.toString(), "situacao", "P"),
                        Map.of("alunoId", aluno2.toString(), "situacao", "P"))),
                professorToken).andExpect(status().isNoContent());

        assertEquals(2, jdbc.queryForObject("""
                select count(*) from notificacao
                 where tipo = 'DRACMAS' and referencia_tipo = 'DRACMAS'
                   and referencia_id = ?
                """, Integer.class, aula));
    }

    @Test
    void criterioDuplicadoEPontualidadeDuplaRetornam409() throws Exception {
        UUID aluno = criarAluno();
        UUID aula = criarAula();
        registrarPresenca(aula, aluno, "P");
        String criterio = criterioRegular();
        lancarCriterio(aula, aluno, criterio);

        assertCodigo(api("POST", "/api/v1/aulas/" + aula + "/criterios",
                criterios(aluno, criterio), professorToken)
                .andExpect(status().isConflict()), "CRITERIO_DUPLICADO");

        lancarCriterio(aula, aluno, "PONTUALIDADE_CULTO");
        assertCodigo(api("POST", "/api/v1/aulas/" + aula + "/criterios",
                criterios(aluno, "PONTUALIDADE_AULA"), professorToken)
                .andExpect(status().isConflict()), "CRITERIO_DUPLICADO");
    }

    @Test
    void visitanteRecebeCreditoUmaVezEAbreDecisaoNaTerceiraVisita() throws Exception {
        UUID aluno = criarAluno();
        UUID primeiraAula = criarAula();
        String nomeDeTeste = "Visitante B10 " + UUID.randomUUID();
        JsonNode primeira = respostaComStatus(api("POST", "/api/v1/visitas",
                Map.of("aulaId", primeiraAula.toString(), "alunoId", aluno.toString(),
                        "novoVisitante", Map.of("nome", nomeDeTeste, "convertido", false)),
                professorToken), 201);
        UUID visitante = jdbc.queryForObject(
                "select visitante_id from visita where aula_id = ?", UUID.class, primeiraAula);
        assertTrue(primeira.get("creditouDracmas").asBoolean());

        JsonNode segunda = registrarVisita(visitante, aluno, criarAula());
        JsonNode terceira = registrarVisita(visitante, aluno, criarAula());

        assertFalse(segunda.get("creditouDracmas").asBoolean());
        assertFalse(terceira.get("creditouDracmas").asBoolean());
        assertFalse(terceira.get("decisaoPendenteId").isNull());
        assertEquals("PENDENTE", jdbc.queryForObject(
                "select decisao from visitante_trimestre where visitante_id = ? and trimestre_id = ?",
                String.class, visitante, trimestreId));
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from lancamento_dracma
                 where visitante_trimestre_id = ? and origem = 'VISITANTE'
                """, Integer.class, jdbc.queryForObject(
                "select id from visitante_trimestre where visitante_id = ? and trimestre_id = ?",
                UUID.class, visitante, trimestreId)));

        UUID decisaoId = UUID.fromString(terceira.get("decisaoPendenteId").asString());
        UUID notificacaoAluno = jdbc.queryForObject("""
                select id from notificacao
                 where destinatario_id = ? and referencia_tipo = 'VISITANTE' and referencia_id = ?
                """, UUID.class, aluno, decisaoId);
        UUID notificacaoProfessor = jdbc.queryForObject("""
                select id from notificacao
                 where destinatario_id = (
                       select id from usuario where perfil = 'PROFESSOR'
                 ) and referencia_tipo = 'VISITANTE' and referencia_id = ?
                """, UUID.class, decisaoId);
        assertEquals(1, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and referencia_tipo = 'VISITANTE' and referencia_id = ?
                """, Integer.class, aluno, decisaoId));

        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        JsonNode notificacoesAluno = resposta(api("GET", "/api/v1/notificacoes", null, alunoToken)
                .andExpect(status().isOk()));
        assertEquals(1, notificacoesAluno.size());
        assertEquals(notificacaoAluno.toString(), notificacoesAluno.get(0).get("id").asString());
        assertFalse(notificacoesAluno.get(0).get("lida").asBoolean());
        api("POST", "/api/v1/notificacoes/" + notificacaoAluno + "/ler", null, alunoToken)
                .andExpect(status().isNoContent());
        assertEquals(true, resposta(api("GET", "/api/v1/notificacoes", null, alunoToken)
                .andExpect(status().isOk())).get(0).get("lida").asBoolean());
        assertCodigo(api("POST", "/api/v1/notificacoes/" + notificacaoProfessor + "/ler",
                null, alunoToken).andExpect(status().isNotFound()), "NAO_ENCONTRADO");
    }

    @Test
    void parametrosEditaveisAplicamValidacoesEAfetamProximoVisitante() throws Exception {
        JsonNode parametros = resposta(api("GET", "/api/v1/parametros", null, professorToken)
                .andExpect(status().isOk()));
        assertTrue(parametros.isArray());

        JsonNode atualizado = resposta(api("PUT", "/api/v1/parametros/DRACMAS_VISITANTE_CONVERTIDO",
                Map.of("valor", 13), professorToken).andExpect(status().isOk()));
        assertEquals("DRACMAS_VISITANTE_CONVERTIDO", atualizado.get("chave").asString());
        assertEquals(13, atualizado.get("valor").asInt());

        assertCodigo(api("PUT", "/api/v1/parametros/FREQUENCIA_MINIMA_PREMIO_PCT",
                Map.of("valor", 101), professorToken).andExpect(status().isBadRequest()),
                "VALIDACAO");
        assertCodigo(api("PUT", "/api/v1/parametros/VISITAS_PARA_DECISAO",
                Map.of("valor", 0), professorToken).andExpect(status().isBadRequest()),
                "VALIDACAO");
        assertCodigo(api("PUT", "/api/v1/parametros/CHAVE_INEXISTENTE",
                Map.of("valor", 1), professorToken).andExpect(status().isNotFound()),
                "NAO_ENCONTRADO");

        UUID aluno = criarAluno();
        UUID aula = criarAula();
        JsonNode visita = respostaComStatus(api("POST", "/api/v1/visitas",
                Map.of("aulaId", aula.toString(), "alunoId", aluno.toString(),
                        "novoVisitante", Map.of("nome", "Visitante parâmetro novo",
                                "convertido", true)),
                professorToken), 201);
        assertEquals(13, visita.get("dracmas").asInt());
    }

    @Test
    void atualizacaoDeParametroAguardaTravaDaLinha() throws Exception {
        String chave = "LOGIN_BLOQUEIO_MINUTOS";
        int valor = jdbc.queryForObject(
                "select valor from parametro where chave = ?", Integer.class, chave);
        CountDownLatch linhaBloqueada = new CountDownLatch(1);
        CountDownLatch liberarLinha = new CountDownLatch(1);
        CountDownLatch atualizacaoIniciada = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> bloqueio = executor.submit(() ->
                    new org.springframework.transaction.support.TransactionTemplate(transactionManager)
                            .executeWithoutResult(status -> {
                                jdbc.queryForObject(
                                        "select valor from parametro where chave = ? for update",
                                        Integer.class, chave);
                                linhaBloqueada.countDown();
                                try {
                                    if (!liberarLinha.await(10, TimeUnit.SECONDS)) {
                                        throw new IllegalStateException("Timeout aguardando liberação da trava");
                                    }
                                } catch (InterruptedException exception) {
                                    Thread.currentThread().interrupt();
                                    throw new IllegalStateException(exception);
                                }
                            }));
            assertTrue(linhaBloqueada.await(5, TimeUnit.SECONDS));

            Future<ParametroService.ParametroResponse> atualizacao = executor.submit(() -> {
                atualizacaoIniciada.countDown();
                return parametros.atualizar(chave, valor);
            });
            assertTrue(atualizacaoIniciada.await(5, TimeUnit.SECONDS));
            assertFalse(atualizacao.isDone());
            liberarLinha.countDown();

            bloqueio.get(5, TimeUnit.SECONDS);
            assertEquals(valor, atualizacao.get(5, TimeUnit.SECONDS).valor());
        } finally {
            liberarLinha.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void enviosConcorrentesDeJustificativaProduzemUmPendenteSo() throws Exception {
        UUID aluno = criarAluno();
        UUID aula = criarAula();
        registrarPresenca(aula, aluno, "F");
        UUID frequenciaId = jdbc.queryForObject(
                "select id from frequencia where aula_id = ? and aluno_id = ?",
                UUID.class, aula, aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<ApiStatus> primeira = executor.submit(() ->
                    criarJustificativaConcorrente(inicio, frequenciaId, alunoToken, "Motivo A"));
            Future<ApiStatus> segunda = executor.submit(() ->
                    criarJustificativaConcorrente(inicio, frequenciaId, alunoToken, "Motivo B"));
            inicio.countDown();

            List<ApiStatus> respostas = List.of(
                    primeira.get(30, TimeUnit.SECONDS), segunda.get(30, TimeUnit.SECONDS));
            assertEquals(1, respostas.stream().filter(resposta -> resposta.status() == 201).count());
            ApiStatus conflito = respostas.stream().filter(resposta -> resposta.status() == 409)
                    .findFirst().orElseThrow();
            assertEquals("JUSTIFICATIVA_JA_PENDENTE", json.readTree(conflito.body()).get("codigo").asString());
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from justificativa_falta
                     where frequencia_id = ? and status = 'PENDENTE'
                    """, Integer.class, frequenciaId));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void decisoesConcorrentesDeJustificativaPermitemUmaSo() throws Exception {
        UUID aluno = criarAluno();
        UUID aula = criarAula();
        registrarPresenca(aula, aluno, "F");
        UUID frequenciaId = jdbc.queryForObject(
                "select id from frequencia where aula_id = ? and aluno_id = ?",
                UUID.class, aula, aluno);
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        api("POST", "/api/v1/frequencias/" + frequenciaId + "/justificativas",
                Map.of("texto", "Motivo de decisão concorrente"), alunoToken)
                .andExpect(status().isCreated());
        UUID justificativaId = jdbc.queryForObject(
                "select id from justificativa_falta where frequencia_id = ?",
                UUID.class, frequenciaId);
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<ApiStatus> aceitar = executor.submit(() ->
                    decidirJustificativaConcorrente(inicio, justificativaId, "aceitar"));
            Future<ApiStatus> rejeitar = executor.submit(() ->
                    decidirJustificativaConcorrente(inicio, justificativaId, "rejeitar"));
            inicio.countDown();

            List<ApiStatus> respostas = List.of(
                    aceitar.get(30, TimeUnit.SECONDS), rejeitar.get(30, TimeUnit.SECONDS));
            assertEquals(1, respostas.stream().filter(resposta -> resposta.status() == 204).count());
            ApiStatus conflito = respostas.stream().filter(resposta -> resposta.status() == 409)
                    .findFirst().orElseThrow();
            assertEquals("JUSTIFICATIVA_JA_DECIDIDA", json.readTree(conflito.body()).get("codigo").asString());
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from justificativa_falta
                     where id = ? and status in ('ACEITA', 'REJEITADA')
                    """, Integer.class, justificativaId));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void resgatesConcorrentesDeAniversarioGeramUmCreditoSo() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<ApiStatus> primeiro = executor.submit(() ->
                    resgatarAniversarioConcorrente(inicio, alunoToken));
            Future<ApiStatus> segundo = executor.submit(() ->
                    resgatarAniversarioConcorrente(inicio, alunoToken));
            inicio.countDown();

            List<ApiStatus> respostas = List.of(
                    primeiro.get(30, TimeUnit.SECONDS), segundo.get(30, TimeUnit.SECONDS));
            assertTrue(respostas.stream().allMatch(resposta -> resposta.status() == 200));
            List<JsonNode> corpos = new java.util.ArrayList<>();
            for (ApiStatus resposta : respostas) {
                corpos.add(json.readTree(resposta.body()));
            }
            assertEquals(1, corpos.stream().filter(corpo -> corpo.get("resgatou").asBoolean()).count());
            assertEquals(1, corpos.stream().filter(corpo -> !corpo.get("resgatou").asBoolean()).count());
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from lancamento_dracma
                     where aluno_id = ? and origem = 'ANIVERSARIO'
                    """, Integer.class, aluno));
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from notificacao
                     where destinatario_id = ? and titulo = 'Presente de aniversário'
                    """, Integer.class, aluno));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void notificacaoObrigatoriaParticipaDaTransacaoDoEvento() throws Exception {
        UUID aluno = criarAluno();
        UUID referencia = UUID.randomUUID();

        org.junit.jupiter.api.Assertions.assertThrows(IllegalTransactionStateException.class, () ->
                notificacoes.notificar(aluno, "DRACMAS", "Teste", "+1: teste",
                        "DRACMAS", referencia));
        org.junit.jupiter.api.Assertions.assertThrows(IllegalStateException.class, () ->
                new TransactionTemplate(transactionManager).execute(status -> {
                    notificacoes.notificar(aluno, "DRACMAS", "Teste", "+1: teste",
                            "DRACMAS", referencia);
                    throw new IllegalStateException("rollback");
                }));

        assertEquals(0, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and referencia_id = ?
                """, Integer.class, aluno, referencia));
    }

    @Test
    void professorEnviaMensagemParaAlunoEAlunoNaoPodeEnviar() throws Exception {
        UUID aluno = criarAluno();
        UUID outroAluno = criarAluno();

        api("POST", "/api/v1/notificacoes/mensagens",
                Map.of("destinatarioId", aluno.toString(), "mensagem", "Lembrete"),
                professorToken).andExpect(status().isNoContent());

        assertEquals(1, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and tipo = 'MENSAGEM'
                   and titulo = 'Mensagem do professor' and mensagem = 'Lembrete'
                   and referencia_tipo is null and referencia_id is null
                """, Integer.class, aluno));
        String alunoToken = autenticarAluno(outroAluno, STUDENT_TEMP_PASSWORD);
        api("POST", "/api/v1/notificacoes/mensagens",
                Map.of("destinatarioId", aluno.toString(), "mensagem", "Não autorizado"),
                alunoToken).andExpect(status().isForbidden());
    }

    @Test
    void avisoParaTurmaIgnoraAlunosDesativados() throws Exception {
        UUID ativo = criarAluno();
        UUID inativo = criarAluno();
        jdbc.update("update usuario set ativo = false where id = ?", inativo);

        api("POST", "/api/v1/notificacoes/mensagens",
                Map.of("turma", true, "mensagem", "Aviso geral"), professorToken)
                .andExpect(status().isNoContent());

        assertEquals(1, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and tipo = 'MENSAGEM'
                   and titulo = 'Aviso para a turma' and mensagem = 'Aviso geral'
                """, Integer.class, ativo));
        assertEquals(0, jdbc.queryForObject("""
                select count(*) from notificacao
                 where destinatario_id = ? and tipo = 'MENSAGEM'
                """, Integer.class, inativo));
    }

    @Test
    void mensagemAvulsaValidaDestinoEConteudo() throws Exception {
        UUID aluno = criarAluno();
        assertCodigo(api("POST", "/api/v1/notificacoes/mensagens",
                Map.of("destinatarioId", aluno.toString(), "turma", true, "mensagem", "Inválida"),
                professorToken).andExpect(status().isBadRequest()), "VALIDACAO");
        assertCodigo(api("POST", "/api/v1/notificacoes/mensagens",
                Map.of("destinatarioId", UUID.randomUUID().toString(), "mensagem", "Olá"),
                professorToken).andExpect(status().isNotFound()), "NAO_ENCONTRADO");
        assertCodigo(api("POST", "/api/v1/notificacoes/mensagens",
                Map.of("turma", true, "mensagem", "x".repeat(501)),
                professorToken).andExpect(status().isBadRequest()), "VALIDACAO");
    }

    @Test
    void extrasTopTresTemTetoDeVinteMasDesafioNao() throws Exception {
        UUID aluno = criarAluno();
        lancarSaldoInicial(aluno, 1_000_000_000);
        assertTrue(resposta(api("GET", "/api/v1/alunos/" + aluno + "/dracmas/extras-restantes",
                null, professorToken).andExpect(status().isOk()))
                .get("noTop3").asBoolean());

        api("POST", "/api/v1/alunos/" + aluno + "/dracmas",
                Map.of("tipo", "EXTRA", "valor", 20, "motivo", "Teste B10"), professorToken)
                .andExpect(status().isCreated());
        assertCodigo(api("POST", "/api/v1/alunos/" + aluno + "/dracmas",
                Map.of("tipo", "EXTRA", "valor", 1, "motivo", "Teste B10"), professorToken)
                .andExpect(status().isConflict()), "LIMITE_EXTRAS_EXCEDIDO");
        api("POST", "/api/v1/alunos/" + aluno + "/dracmas",
                Map.of("tipo", "DESAFIO", "valor", 100, "motivo", "Teste B10"), professorToken)
                .andExpect(status().isCreated());
    }

    @Test
    void rankingDesempataPorPresencasEIdentificaInativo() throws Exception {
        UUID maisPresencas = criarAluno();
        UUID menosPresencas = criarAluno();
        UUID inativo = criarAluno();
        lancarSaldoInicial(maisPresencas, 100);
        lancarSaldoInicial(menosPresencas, 100);
        lancarSaldoInicial(inativo, 100);

        List<UUID> aulas = aulasComFrequenciaMinima(5);
        setFrequencias(aulas, maisPresencas, i -> "P");
        setFrequencias(aulas, menosPresencas, i -> i == 0 ? "F" : "P");
        setFrequencias(aulas, inativo, i -> i == 0 ? "P" : "F");

        int diferenca = saldo(maisPresencas) - saldo(menosPresencas);
        if (diferenca > 0) {
            api("POST", "/api/v1/alunos/" + menosPresencas + "/dracmas",
                    Map.of("tipo", "EXTRA", "valor", diferenca, "motivo", "Desempate B10"),
                    professorToken).andExpect(status().isCreated());
        } else if (diferenca < 0) {
            api("POST", "/api/v1/alunos/" + maisPresencas + "/dracmas",
                    Map.of("tipo", "EXTRA", "valor", -diferenca, "motivo", "Desempate B10"),
                    professorToken).andExpect(status().isCreated());
        }

        JsonNode itens = respostaComStatus(api("GET", "/api/v1/rankings/dracmas?escopo=TRIMESTRE_ATUAL",
                null, null), 200).get("itens");
        JsonNode itemMaisPresencas = item(itens, maisPresencas);
        JsonNode itemMenosPresencas = item(itens, menosPresencas);
        JsonNode itemInativo = item(itens, inativo);
        assertTrue(itemMaisPresencas.get("posicao").asInt() < itemMenosPresencas.get("posicao").asInt());
        assertTrue(itemInativo.get("inativo").asBoolean());
        assertTrue(itemInativo.get("posicao").isNull());
        assertFalse(itemInativo.has("nome"));
        assertFalse(itemInativo.has("dataNascimento"));

        JsonNode perfil = resposta(api("GET", "/api/v1/perfis/" + inativo,
                null, professorToken).andExpect(status().isOk()));
        assertFalse(perfil.has("nome"));
        assertFalse(perfil.has("dataNascimento"));
        assertTrue(perfil.get("posicaoDracmas").isNull());
        assertTrue(perfil.get("posicaoDesempenho").isNull());
    }

    @Test
    void perfilPublicoIncluiPosicoesEEscondeAlunoDesativadoDeOutroAluno() throws Exception {
        UUID aluno = criarAluno();
        UUID outroAluno = criarAluno();
        JsonNode perfil = resposta(api("GET", "/api/v1/perfis/" + aluno,
                null, professorToken).andExpect(status().isOk()));

        assertTrue(perfil.get("posicaoDracmas").asInt() > 0);
        assertTrue(perfil.get("posicaoDesempenho").asInt() > 0);

        jdbc.update("update usuario set ativo = false where id = ?", aluno);
        String outroToken = autenticarAluno(outroAluno, STUDENT_TEMP_PASSWORD);
        assertCodigo(api("GET", "/api/v1/perfis/" + aluno, null, outroToken)
                .andExpect(status().isNotFound()), "NAO_ENCONTRADO");
    }

    @Test
    void badgesCatalogamConcedemRestauramERemovem() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);

        JsonNode catalogo = resposta(api("GET", "/api/v1/badges", null, alunoToken)
                .andExpect(status().isOk()));
        assertTrue(catalogo.isArray());

        JsonNode criado = resposta(api("POST", "/api/v1/badges",
                Map.of("nome", "Badge integração",
                        "descricao", "Conquista de teste",
                        "imagemUrl", "https://cdn.example.com/badge.png"),
                professorToken).andExpect(status().isCreated()));
        UUID badgeId = UUID.fromString(criado.get("id").asString());
        assertEquals("PERSONALIZADO", criado.get("tipo").asString());

        api("POST", "/api/v1/alunos/" + aluno + "/badges",
                Map.of("badgeId", badgeId.toString()), professorToken)
                .andExpect(status().isCreated());
        JsonNode concedidos = resposta(api("GET", "/api/v1/alunos/" + aluno + "/badges",
                null, alunoToken).andExpect(status().isOk()));
        assertEquals(1, concedidos.size());
        assertEquals(badgeId.toString(), concedidos.get(0).get("id").asString());

        assertCodigo(api("POST", "/api/v1/alunos/" + aluno + "/badges",
                Map.of("badgeId", badgeId.toString()), professorToken)
                .andExpect(status().isConflict()), "BADGE_JA_CONCEDIDO");

        api("DELETE", "/api/v1/alunos/" + aluno + "/badges/" + badgeId,
                null, professorToken).andExpect(status().isNoContent());
        assertCodigo(api("DELETE", "/api/v1/alunos/" + aluno + "/badges/" + badgeId,
                null, professorToken).andExpect(status().isNotFound()), "NAO_ENCONTRADO");
        concedidos = resposta(api("GET", "/api/v1/alunos/" + aluno + "/badges",
                null, alunoToken).andExpect(status().isOk()));
        assertEquals(0, concedidos.size());

        api("POST", "/api/v1/alunos/" + aluno + "/badges",
                Map.of("badgeId", badgeId.toString()), professorToken)
                .andExpect(status().isCreated());
        JsonNode perfil = resposta(api("GET", "/api/v1/perfis/" + aluno,
                null, professorToken).andExpect(status().isOk()));
        assertTrue(perfil.get("badges").isArray());
        assertEquals(1, perfil.get("badges").size());
    }

    @Test
    void concessaoAutomaticaDeBadgeEhIdempotente() throws Exception {
        UUID aluno = criarAluno();

        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            assertEquals("Aluno modelo",
                    badges.concederPorCodigoSeNovo(aluno, "ALUNO_MODELO").orElseThrow());
            assertTrue(badges.concederPorCodigoSeNovo(aluno, "ALUNO_MODELO").isEmpty());
            badges.concederPorCodigo(aluno, "ALUNO_MODELO");
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) from aluno_badge ab
                      join badge b on b.id = ab.badge_id
                     where ab.aluno_id = ? and b.codigo = 'ALUNO_MODELO'
                    """, Integer.class, aluno));
        });
    }

    @Test
    void falhasDeLoginConcorrentesNaoPerdemIncrementos() throws Exception {
        UUID aluno = criarAluno();
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> primeiro = executor.submit(() -> {
                registrarFalhaLoginConcorrente(inicio, aluno);
                return null;
            });
            Future<?> segundo = executor.submit(() -> {
                registrarFalhaLoginConcorrente(inicio, aluno);
                return null;
            });
            inicio.countDown();
            primeiro.get(10, TimeUnit.SECONDS);
            segundo.get(10, TimeUnit.SECONDS);

            assertEquals(2, jdbc.queryForObject(
                    "select tentativas_login_falhas from usuario where id = ?",
                    Integer.class, aluno));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void refreshConcorrenteConsomeTokenUmaVezSo() throws Exception {
        UUID aluno = criarAluno();
        JsonNode login = resposta(api("POST", "/api/v1/auth/login",
                Map.of("nomeUsuario", nomeUsuario(aluno), "senha", STUDENT_TEMP_PASSWORD), null)
                .andExpect(status().isOk()));
        String refreshToken = login.get("refreshToken").asString();
        CountDownLatch inicio = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<ApiStatus> primeiro = executor.submit(() ->
                    refreshConcorrente(inicio, refreshToken));
            Future<ApiStatus> segundo = executor.submit(() ->
                    refreshConcorrente(inicio, refreshToken));
            inicio.countDown();
            List<ApiStatus> respostas = List.of(
                    primeiro.get(30, TimeUnit.SECONDS), segundo.get(30, TimeUnit.SECONDS));

            assertEquals(1, respostas.stream().filter(resposta -> resposta.status() == 200).count());
            assertEquals(1, respostas.stream().filter(resposta -> resposta.status() == 401).count());
            ApiStatus rejeitada = respostas.stream()
                    .filter(resposta -> resposta.status() == 401).findFirst().orElseThrow();
            assertEquals("TOKEN_JA_USADO", json.readTree(rejeitada.body()).get("codigo").asString());
            assertEquals(2, jdbc.queryForObject("""
                    select count(*)
                      from refresh_token rt join sessao s on s.id = rt.sessao_id
                     where s.usuario_id = ?
                    """, Integer.class, aluno));
            assertEquals(1, jdbc.queryForObject("""
                    select count(*) filter (where rt.usado_em is null)
                      from refresh_token rt join sessao s on s.id = rt.sessao_id
                     where s.usuario_id = ?
                    """, Integer.class, aluno));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void gerarAulasPadraoEhIdempotente() throws Exception {
        String inicio = "2037-01-01";
        String fim = "2037-01-31";
        JsonNode primeira = resposta(api("POST", "/api/v1/aulas/gerar",
                Map.of("inicio", inicio, "fim", fim), professorToken).andExpect(status().isOk()));
        JsonNode segunda = resposta(api("POST", "/api/v1/aulas/gerar",
                Map.of("inicio", inicio, "fim", fim), professorToken).andExpect(status().isOk()));

        assertTrue(primeira.get("criadas").asInt() > 0);
        assertEquals(0, segunda.get("criadas").asInt());
        assertEquals(primeira.get("criadas").asInt(), jdbc.queryForObject("""
                select count(*) from aula where data between ? and ?
                """, Integer.class, LocalDate.parse(inicio), LocalDate.parse(fim)));
    }

    @Test
    void elegibilidadeDaPremiacaoDesclassificaFrequenciaBaixaEFaltaRecente() throws Exception {
        UUID frequenciaBaixa = criarAluno();
        UUID faltaRecente = criarAluno();
        UUID elegivel = criarAluno();
        List<UUID> aulas = aulasComFrequenciaMinima(5);
        setFrequencias(aulas, frequenciaBaixa,
                i -> i < Math.floor(aulas.size() * 0.75) ? "P" : "F");
        setFrequencias(aulas, faltaRecente, i -> i == 0 ? "F" : "P");
        setFrequencias(aulas, elegivel, i -> "P");
        lancarCriteriosEmTodasAulas(aulas, elegivel);

        JsonNode resultados = respostaComStatus(api("GET", "/api/v1/periodos/" + trimestreId + "/resultado",
                null, professorToken), 200);

        JsonNode resultadoBaixa = item(resultados, frequenciaBaixa);
        JsonNode resultadoFalta = item(resultados, faltaRecente);
        JsonNode resultadoElegivel = item(resultados, elegivel);
        assertEquals("FREQUENCIA_BAIXA", resultadoBaixa.get("motivoInelegivel").asString());
        assertEquals("FALTA_NAS_3_ULTIMAS", resultadoFalta.get("motivoInelegivel").asString());
        assertFalse(resultadoBaixa.get("premiado").asBoolean());
        assertFalse(resultadoFalta.get("premiado").asBoolean());
        assertTrue(resultadoElegivel.get("premiado").asBoolean());
    }

    @Test
    void encerrarArquivaOResultadoEReabrirPermiteEncerrarDeNovo() throws Exception {
        UUID aluno = criarAluno();
        UUID alunoPresente = criarAluno();
        String base = "/api/v1/periodos/" + trimestreId;

        Boolean encerrado = jdbc.queryForObject(
                "select encerrado_em is not null from periodo where id = ?", Boolean.class, trimestreId);
        if (Boolean.TRUE.equals(encerrado)) {
            api("POST", base + "/reabrir", null, professorToken).andExpect(status().isNoContent());
        }
        List<UUID> aulasComRegistro = jdbc.query("""
                select a.id from aula a
                 where a.tipo = 'EBD' and a.status = 'ATIVA'
                   and a.data between (
                       select data_inicio from periodo where id = ?
                   ) and (
                       select data_fim from periodo where id = ?
                   )
                   and exists (select 1 from frequencia f where f.aula_id = a.id)
                 order by a.data, a.id
                """, (rs, rowNum) -> rs.getObject("id", UUID.class), trimestreId, trimestreId);
        if (aulasComRegistro.isEmpty()) {
            aulasComRegistro = List.of(criarAula());
        }
        for (UUID aula : aulasComRegistro) {
            registrarPresenca(aula, alunoPresente, "P");
        }

        JsonNode primeiraConclusao = resposta(api("POST", base + "/encerrar", null, professorToken)
                .andExpect(status().isOk()));
        JsonNode badgesAlunoPresente = item(primeiraConclusao.get("badgesConcedidos"), alunoPresente);
        assertTrue(badgesAlunoPresente.get("badges").toString().contains("100% presença"));
        assertTrue(badgesAlunoPresente.get("badges").toString().contains("Aluno modelo"));
        JsonNode arquivado = respostaComStatus(api("GET", base + "/resultado", null, professorToken), 200);
        assertEquals("SEM_FREQUENCIA", item(arquivado, aluno).get("motivoInelegivel").asString());

        JsonNode segundaConclusao = resposta(api("POST", base + "/encerrar", null, professorToken)
                .andExpect(status().isOk()));
        assertEquals(0, segundaConclusao.get("badgesConcedidos").size());
        api("POST", base + "/reabrir", null, professorToken).andExpect(status().isNoContent());
        JsonNode terceiraConclusao = resposta(api("POST", base + "/encerrar", null, professorToken)
                .andExpect(status().isOk()));
        assertEquals(0, terceiraConclusao.get("badgesConcedidos").size());
        api("POST", base + "/reabrir", null, professorToken).andExpect(status().isNoContent());
    }

    @Test
    void alunoAcessaApenasSeusDadosNosEndpointsProtegidosPorIdentificador() throws Exception {
        UUID aluno = criarAluno();
        UUID outroAluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        List<String> rotasDoAluno = List.of(
                "/api/v1/alunos/" + aluno + "/desempenho",
                "/api/v1/alunos/" + aluno + "/saldo",
                "/api/v1/alunos/" + aluno + "/extrato",
                "/api/v1/alunos/" + aluno + "/frequencias",
                "/api/v1/alunos/" + aluno);
        List<String> rotasDeOutroAluno = List.of(
                "/api/v1/alunos/" + outroAluno + "/desempenho",
                "/api/v1/alunos/" + outroAluno + "/saldo",
                "/api/v1/alunos/" + outroAluno + "/extrato",
                "/api/v1/alunos/" + outroAluno + "/frequencias",
                "/api/v1/alunos/" + outroAluno);

        for (int i = 0; i < rotasDoAluno.size(); i++) {
            String rotaDoAluno = rotasDoAluno.get(i);
            String rotaDeOutroAluno = rotasDeOutroAluno.get(i);

            api("GET", rotaDoAluno, null, null).andExpect(status().isUnauthorized());
            api("GET", rotaDoAluno, null, alunoToken).andExpect(status().isOk());
            api("GET", rotaDeOutroAluno, null, alunoToken).andExpect(status().isForbidden());
            api("GET", rotaDeOutroAluno, null, professorToken).andExpect(status().isOk());
        }
    }

    @Test
    void cadaRotaRestritaExigeProfessor() throws Exception {
        UUID aluno = criarAluno();
        String alunoToken = autenticarAluno(aluno, STUDENT_TEMP_PASSWORD);
        LocalDate hoje = LocalDate.now(RECIFE);
        LocalDate inicioTrimestre = hoje.withMonth(((hoje.getMonthValue() - 1) / 3) * 3 + 1)
                .withDayOfMonth(1);
        LocalDate fimTrimestre = inicioTrimestre.plusMonths(3).minusDays(1);
        String id = UUID.randomUUID().toString();
        Map<String, Object> alunoRequest = Map.of(
                "nomeUsuario", "rota" + UUID.randomUUID().toString().replace("-", "").substring(0, 12),
                "nome", "Aluno teste B10",
                "dataNascimento", hoje.minusYears(15).toString(),
                "senhaTemporaria", STUDENT_TEMP_PASSWORD);
        Map<String, Object> eventoRequest = Map.of(
                "titulo", "Evento de teste", "data", hoje.toString(),
                "descricao", "Evento de integração", "cor", "#123456", "categoria", "OUTRO");
        Map<String, Object> frequenciaRequest = Map.of(
                "itens", List.of(Map.of("alunoId", id, "situacao", "P")));
        Map<String, Object> criterioRequest = Map.of(
                "lancamentos", List.of(Map.of("alunoId", id, "criterio", "PRESENCA")));
        Map<String, Object> periodRequest = Map.of(
                "rotulo", "Sobreposicao B10 " + id.substring(0, 8),
                "dataInicio", inicioTrimestre.toString(), "dataFim", fimTrimestre.toString());
        Map<String, Object> visitanteRequest = Map.of(
                "aulaId", id, "alunoId", id, "visitanteId", id);
        Map<String, Object> alunoDataRequest = Map.of(
                "nome", "Aluno teste B10", "dataNascimento", hoje.minusYears(15).toString(),
                "bio", "Teste de autorização");
        Map<String, Object> criacaoProduto = Map.of(
                "nome", "Produto de teste B10", "tipo", "FISICO",
                "descricao", "Teste de autorização", "precoDracmas", 0);
        Map<String, Object> atualizacaoProduto = Map.of(
                "nome", "Produto de teste B10", "ativo", true, "precoDracmas", 0);
        List<RequestSpec> rotas = List.of(
                new RequestSpec("GET", "/api/v1/auditoria", null),
                new RequestSpec("POST", "/api/v1/aulas",
                        Map.of("tipo", "DOUTRINA", "data", hoje.toString())),
                new RequestSpec("POST", "/api/v1/aulas/gerar",
                        Map.of("inicio", hoje.toString(), "fim", hoje.toString())),
                new RequestSpec("GET", "/api/v1/aulas", null),
                new RequestSpec("GET", "/api/v1/aulas/" + id, null),
                new RequestSpec("POST", "/api/v1/aulas/" + id + "/cancelar", null),
                new RequestSpec("POST", "/api/v1/aulas/" + id + "/realocar",
                        Map.of("novaData", hoje.toString())),
                new RequestSpec("PATCH", "/api/v1/aulas/" + id + "/ultima-do-trimestre",
                        Map.of("valor", true)),
                new RequestSpec("DELETE", "/api/v1/aulas/" + id, null),
                new RequestSpec("POST", "/api/v1/eventos", eventoRequest),
                new RequestSpec("PUT", "/api/v1/eventos/" + id, eventoRequest),
                new RequestSpec("DELETE", "/api/v1/eventos/" + id, null),
                new RequestSpec("POST", "/api/v1/periodos", periodRequest),
                new RequestSpec("PUT", "/api/v1/periodos/" + id,
                        Map.of("dataInicio", inicioTrimestre.toString(), "dataFim", fimTrimestre.toString())),
                new RequestSpec("GET", "/api/v1/alunos", null),
                new RequestSpec("POST", "/api/v1/alunos", alunoRequest),
                new RequestSpec("PUT", "/api/v1/alunos/" + id, alunoDataRequest),
                new RequestSpec("DELETE", "/api/v1/alunos/" + id + "/foto", null),
                new RequestSpec("PATCH", "/api/v1/alunos/" + id + "/ativo", Map.of("ativo", true)),
                new RequestSpec("POST", "/api/v1/alunos/" + id + "/senha-temporaria",
                        Map.of("senhaTemporaria", STUDENT_TEMP_PASSWORD)),
                new RequestSpec("DELETE", "/api/v1/alunos/" + id + "/sessoes", null),
                new RequestSpec("GET", "/api/v1/visitantes", null),
                new RequestSpec("POST", "/api/v1/visitas", visitanteRequest),
                new RequestSpec("PATCH", "/api/v1/visitantes/" + id, Map.of("convertido", true)),
                new RequestSpec("GET", "/api/v1/visitantes/decisoes", null),
                new RequestSpec("POST", "/api/v1/visitantes/decisoes/" + id + "/aprovar", alunoRequest),
                new RequestSpec("POST", "/api/v1/visitantes/decisoes/" + id + "/manter", null),
                new RequestSpec("POST", "/api/v1/alunos/" + id + "/dracmas",
                        Map.of("tipo", "EXTRA", "valor", 1, "motivo", "Teste de autorização")),
                new RequestSpec("GET", "/api/v1/alunos/" + id + "/dracmas/extras-restantes", null),
                new RequestSpec("POST", "/api/v1/alunos/" + id + "/saldo-inicial", Map.of("valor", 1)),
                new RequestSpec("POST", "/api/v1/alunos/" + id + "/ajustes",
                        Map.of("valor", 1, "motivo", "Teste de autorização")),
                new RequestSpec("POST", "/api/v1/alunos/" + id + "/remocoes",
                        Map.of("valor", 1, "motivo", "Teste de autorização")),
                new RequestSpec("GET", "/api/v1/aulas/" + id + "/frequencias", null),
                new RequestSpec("PUT", "/api/v1/aulas/" + id + "/frequencias", frequenciaRequest),
                new RequestSpec("POST", "/api/v1/aulas/" + id + "/criterios", criterioRequest),
                new RequestSpec("GET", "/api/v1/aulas/" + id + "/criterios/anterior", null),
                new RequestSpec("GET", "/api/v1/justificativas", null),
                new RequestSpec("POST", "/api/v1/justificativas/" + id + "/aceitar", null),
                new RequestSpec("POST", "/api/v1/justificativas/" + id + "/rejeitar", null),
                new RequestSpec("POST", "/api/v1/periodos/" + id + "/encerrar", null),
                new RequestSpec("POST", "/api/v1/periodos/" + id + "/reabrir", null),
                new RequestSpec("GET", "/api/v1/periodos/" + id + "/resultado", null),
                new RequestSpec("GET", "/api/v1/produtos?incluirInativos=true", null),
                new RequestSpec("POST", "/api/v1/produtos", criacaoProduto),
                new RequestSpec("PUT", "/api/v1/produtos/" + id, atualizacaoProduto),
                new RequestSpec("POST", "/api/v1/versiculos/lote",
                        Map.of("versiculos", List.of(Map.of(
                                "referencia", "Referência teste B10", "texto", "Texto de teste")))));
        for (RequestSpec rota : rotas) {
            assertStatus(rota, null, 401);
            assertStatus(rota, alunoToken, 403);
            MvcResult respostaProfessor = executarComRollback(rota);
            int statusProfessor = respostaProfessor.getResponse().getStatus();
            assertTrue(statusProfessor != 401 && statusProfessor != 403,
                    rota.method() + " " + rota.path() + " negou o professor com " + statusProfessor);
        }
    }

    @Test
    void cincoFalhasBloqueiamTrintaMinutosESenhaTemporariaExigeTroca() throws Exception {
        UUID bloqueado = criarAluno();
        String usuarioBloqueado = nomeUsuario(bloqueado);
        JsonNode inexistente = resposta(api("POST", "/api/v1/auth/login",
                Map.of("nomeUsuario", usuarioBloqueado + "x", "senha", "incorreta"), null)
                .andExpect(status().isUnauthorized()));

        for (int tentativa = 1; tentativa <= 5; tentativa++) {
            ResultActions respostaLogin = api("POST", "/api/v1/auth/login",
                    Map.of("nomeUsuario", usuarioBloqueado, "senha", "incorreta"), null);
            if (tentativa < 5) {
                JsonNode erro = resposta(respostaLogin.andExpect(status().isUnauthorized()));
                assertEquals(inexistente.get("message").asString(), erro.get("message").asString());
            } else {
                assertCodigo(respostaLogin.andExpect(status().isLocked()), "CONTA_BLOQUEADA");
            }
        }
        assertTrue(jdbc.queryForObject("""
                select bloqueado_ate between current_timestamp + interval '29 minutes'
                                        and current_timestamp + interval '31 minutes'
                  from usuario where id = ?
                """, Boolean.class, bloqueado));

        UUID troca = criarAluno();
        String nomeTroca = nomeUsuario(troca);
        ResultActions respostaLogin = api("POST", "/api/v1/auth/login",
                Map.of("nomeUsuario", nomeTroca, "senha", STUDENT_TEMP_PASSWORD), null)
                .andExpect(status().isOk());
        JsonNode login = resposta(respostaLogin);
        String token = login.get("accessToken").asString();
        String loginJson = login.toString().toLowerCase(java.util.Locale.ROOT);
        assertFalse(loginJson.contains("senhahash"));
        assertFalse(loginJson.contains("senha_hash"));
        assertFalse(loginJson.contains("refresh_token"));
        assertTrue(login.get("usuario").get("deveTrocarSenha").asBoolean());
        assertFalse(login.has("senhaHash"));
        assertFalse(login.get("usuario").has("senhaHash"));
        assertFalse(respostaLogin.andReturn().getResponse().containsHeader("Set-Cookie"));
        assertCodigo(api("GET", "/api/v1/visitantes", null, token)
                .andExpect(status().isForbidden()), "TROCA_SENHA_OBRIGATORIA");
        api("POST", "/api/v1/auth/trocar-senha",
                Map.of("senhaAtual", STUDENT_TEMP_PASSWORD, "novaSenha", NEW_PASSWORD), token)
                .andExpect(status().isOk());
        String auditoria = resposta(api("GET", "/api/v1/auditoria?entidade=usuario&size=100",
                null, professorToken).andExpect(status().isOk()))
                .toString().toLowerCase(java.util.Locale.ROOT);
        assertFalse(auditoria.contains("senha_hash"));
        assertFalse(auditoria.contains("refresh_token"));
        assertFalse(auditoria.contains("token_hash"));
        assertFalse(auditoria.contains(STUDENT_TEMP_PASSWORD.toLowerCase(java.util.Locale.ROOT)));
        assertFalse(auditoria.contains(NEW_PASSWORD.toLowerCase(java.util.Locale.ROOT)));
        assertFalse(auditoria.contains(token.toLowerCase(java.util.Locale.ROOT)));
    }

    private String autenticarProfessor() throws Exception {
        JsonNode login = resposta(api("POST", "/api/v1/auth/login",
                Map.of("nomeUsuario", PROFESSOR, "senha", professorPassword), null)
                .andExpect(status().isOk()));
        String token = login.get("accessToken").asString();
        if (login.get("usuario").get("deveTrocarSenha").asBoolean()) {
            JsonNode tokens = resposta(api("POST", "/api/v1/auth/trocar-senha",
                    Map.of("senhaAtual", professorPassword, "novaSenha", NEW_PASSWORD), token)
                    .andExpect(status().isOk()));
            professorPassword = NEW_PASSWORD;
            return tokens.get("accessToken").asString();
        }
        return token;
    }

    private ApiStatus criarJustificativaConcorrente(CountDownLatch inicio,
            UUID frequenciaId, String token, String texto) throws Exception {
        inicio.await();
        var response = api("POST", "/api/v1/frequencias/" + frequenciaId + "/justificativas",
                Map.of("texto", texto), token).andReturn().getResponse();
        return new ApiStatus(response.getStatus(), response.getContentAsString());
    }

    private ApiStatus decidirJustificativaConcorrente(CountDownLatch inicio,
            UUID justificativaId, String decisao) throws Exception {
        inicio.await();
        var response = api("POST", "/api/v1/justificativas/" + justificativaId + "/" + decisao,
                null, professorToken).andReturn().getResponse();
        return new ApiStatus(response.getStatus(), response.getContentAsString());
    }

    private ApiStatus resgatarAniversarioConcorrente(CountDownLatch inicio, String token)
            throws Exception {
        inicio.await();
        var response = api("POST", "/api/v1/aniversario/resgatar", null, token)
                .andReturn().getResponse();
        return new ApiStatus(response.getStatus(), response.getContentAsString());
    }

    private void registrarFalhaLoginConcorrente(CountDownLatch inicio, UUID alunoId)
            throws InterruptedException {
        inicio.await();
        authWrites.registrarFalhaLogin(alunoId, 10, 30);
    }

    private ApiStatus refreshConcorrente(CountDownLatch inicio, String token) throws Exception {
        inicio.await();
        var response = api("POST", "/api/v1/auth/refresh",
                Map.of("refreshToken", token), null).andReturn().getResponse();
        return new ApiStatus(response.getStatus(), response.getContentAsString());
    }

    private String autenticarAluno(UUID aluno, String senha) throws Exception {
        String username = nomeUsuario(aluno);
        JsonNode login = resposta(api("POST", "/api/v1/auth/login",
                Map.of("nomeUsuario", username, "senha", senha), null).andExpect(status().isOk()));
        JsonNode tokens = resposta(api("POST", "/api/v1/auth/trocar-senha",
                Map.of("senhaAtual", senha, "novaSenha", NEW_PASSWORD),
                login.get("accessToken").asString()).andExpect(status().isOk()));
        return tokens.get("accessToken").asString();
    }

    private UUID criarAluno() throws Exception {
        String username = "b10" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        JsonNode aluno = resposta(api("POST", "/api/v1/alunos",
                Map.of("nomeUsuario", username, "nome", "Aluno teste B10",
                        "dataNascimento", LocalDate.now(RECIFE).minusYears(15).toString(),
                        "senhaTemporaria", STUDENT_TEMP_PASSWORD),
                professorToken).andExpect(status().isCreated()));
        return UUID.fromString(aluno.get("id").asString());
    }

    private UUID trimestreAtual() throws Exception {
        LocalDate hoje = LocalDate.now(RECIFE);
        UUID existente = jdbc.query("""
                select id from periodo
                 where tipo = 'TRIMESTRE' and ? between data_inicio and data_fim
                 order by data_inicio desc limit 1
                """, rs -> rs.next() ? rs.getObject("id", UUID.class) : null, hoje);
        if (existente != null) {
            return existente;
        }
        int mesInicio = ((hoje.getMonthValue() - 1) / 3) * 3 + 1;
        LocalDate inicio = LocalDate.of(hoje.getYear(), mesInicio, 1);
        LocalDate fim = inicio.plusMonths(3).minusDays(1);
        JsonNode periodo = resposta(api("POST", "/api/v1/periodos",
                Map.of("rotulo", "Trimestre teste B10 " + inicio,
                        "dataInicio", inicio.toString(), "dataFim", fim.toString()),
                professorToken).andExpect(status().isCreated()));
        return UUID.fromString(periodo.get("id").asString());
    }

    private UUID criarAula() throws Exception {
        LocalDate hoje = LocalDate.now(RECIFE);
        for (int diasAtras = 1; diasAtras <= 90; diasAtras++) {
            LocalDate data = hoje.minusDays(diasAtras);
            Boolean existe = jdbc.queryForObject(
                    "select exists(select 1 from aula where tipo = 'EBD' and data = ?)",
                    Boolean.class, data);
            if (Boolean.FALSE.equals(existe)
                    && Boolean.TRUE.equals(jdbc.queryForObject(
                            "select exists(select 1 from periodo where id = ? and ? between data_inicio and data_fim)",
                            Boolean.class, trimestreId, data))) {
                JsonNode aula = resposta(api("POST", "/api/v1/aulas",
                        Map.of("tipo", "EBD", "data", data.toString()), professorToken)
                        .andExpect(status().isCreated()));
                return UUID.fromString(aula.get("id").asString());
            }
        }
        throw new IllegalStateException("Não há datas livres para criar aula no trimestre de teste");
    }

    private UUID garantirAulaDaSemana(String tipo, LocalDate data) throws Exception {
        UUID existente = jdbc.query("""
                select id from aula where tipo = ? and data = ?
                """, rs -> rs.next() ? rs.getObject("id", UUID.class) : null, tipo, data);
        if (existente != null) {
            jdbc.update("update aula set status = 'ATIVA' where id = ?", existente);
            return existente;
        }
        JsonNode aula = resposta(api("POST", "/api/v1/aulas",
                Map.of("tipo", tipo, "data", data.toString()), professorToken)
                .andExpect(status().isCreated()));
        return UUID.fromString(aula.get("id").asString());
    }

    private List<UUID> aulasComFrequenciaMinima(int minimo) throws Exception {
        LocalDate hoje = LocalDate.now(RECIFE);
        List<UUID> aulas = jdbc.query("""
                select a.id from aula a
                 where a.tipo = 'EBD' and a.status = 'ATIVA'
                   and a.data <= ?
                   and a.data between (
                       select data_inicio from periodo where id = ?
                   ) and (
                       select data_fim from periodo where id = ?
                   )
                 order by a.data desc, a.id
                """, (rs, rowNum) -> rs.getObject("id", UUID.class),
                LocalDate.now(RECIFE), trimestreId, trimestreId);
        while (aulas.size() < minimo) {
            criarAula();
            aulas = jdbc.query("""
                    select a.id from aula a
                     where a.tipo = 'EBD' and a.status = 'ATIVA'
                       and a.data <= ?
                       and a.data between (
                           select data_inicio from periodo where id = ?
                       ) and (
                           select data_fim from periodo where id = ?
                       )
                     order by a.data desc, a.id
                    """, (rs, rowNum) -> rs.getObject("id", UUID.class),
                    LocalDate.now(RECIFE), trimestreId, trimestreId);
        }
        if (aulas.size() > 100) {
            return aulas.subList(0, 100);
        }
        return aulas;
    }

    private void registrarPresenca(UUID aula, UUID aluno, String situacao) throws Exception {
        api("PUT", "/api/v1/aulas/" + aula + "/frequencias",
                Map.of("itens", List.of(Map.of("alunoId", aluno.toString(), "situacao", situacao))),
                professorToken).andExpect(status().isNoContent());
    }

    private void setFrequencias(List<UUID> aulas, UUID aluno, IntFunction<String> situacao)
            throws Exception {
        for (int i = 0; i < aulas.size(); i++) {
            api("PUT", "/api/v1/aulas/" + aulas.get(i) + "/frequencias",
                    Map.of("itens", List.of(Map.of("alunoId", aluno.toString(),
                            "situacao", situacao.apply(i)))), professorToken)
                    .andExpect(status().isNoContent());
        }
    }

    private String criterioRegular() throws Exception {
        JsonNode criterios = resposta(api("GET", "/api/v1/criterios", null, professorToken)
                .andExpect(status().isOk()));
        for (JsonNode criterio : criterios) {
            String codigo = criterio.get("codigo").asString();
            if (!codigo.equals("PRESENCA") && !codigo.startsWith("PONTUALIDADE_")) {
                return codigo;
            }
        }
        throw new IllegalStateException("Não há critério regular ativo para os testes");
    }

    private void lancarCriterio(UUID aula, UUID aluno, String criterio) throws Exception {
        api("POST", "/api/v1/aulas/" + aula + "/criterios",
                criterios(aluno, criterio), professorToken).andExpect(status().isNoContent());
    }

    private Map<String, Object> criterios(UUID aluno, String criterio) {
        return Map.of("lancamentos", List.of(Map.of(
                "alunoId", aluno.toString(), "criterio", criterio)));
    }

    private void lancarSaldoInicial(UUID aluno, int valor) throws Exception {
        api("POST", "/api/v1/alunos/" + aluno + "/saldo-inicial",
                Map.of("valor", valor), professorToken).andExpect(status().isCreated());
    }

    private JsonNode registrarVisita(UUID visitante, UUID aluno, UUID aula) throws Exception {
        return resposta(api("POST", "/api/v1/visitas",
                Map.of("aulaId", aula.toString(), "alunoId", aluno.toString(),
                        "visitanteId", visitante.toString()), professorToken)
                .andExpect(status().isCreated()));
    }

    private int saldo(UUID aluno) {
        Integer saldo = jdbc.queryForObject(
                "select saldo_dracmas from usuario where id = ?", Integer.class, aluno);
        return saldo == null ? 0 : saldo;
    }

    private long totalCriterios(UUID aula, UUID aluno) {
        Long total = jdbc.queryForObject("""
                select coalesce(sum(valor), 0) from lancamento_dracma
                 where aula_id = ? and aluno_id = ? and criterio_id is not null
                """, Long.class, aula, aluno);
        return total == null ? 0 : total;
    }

    private long pontos(UUID aula, UUID aluno) {
        Long total = jdbc.queryForObject("""
                select coalesce(sum(valor), 0) from lancamento_dracma
                 where aula_id = ? and aluno_id = ? and criterio_id is not null and conta_pontos = true
                """, Long.class, aula, aluno);
        return total == null ? 0 : total;
    }

    private String nomeUsuario(UUID aluno) {
        return jdbc.queryForObject("select nome_usuario from usuario where id = ?", String.class, aluno);
    }

    private void lancarCriteriosEmTodasAulas(List<UUID> aulas, UUID aluno) throws Exception {
        List<String> codigos = jdbc.query("""
                select codigo from criterio
                 where ativo = true and codigo <> 'PRESENCA'
                   and codigo not like 'PONTUALIDADE_%'
                 order by codigo
                """, (rs, rowNum) -> rs.getString("codigo"));
        for (UUID aula : aulas) {
            List<Map<String, String>> lancamentos = codigos.stream()
                    .map(codigo -> Map.of("alunoId", aluno.toString(), "criterio", codigo))
                    .toList();
            if (!lancamentos.isEmpty()) {
                api("POST", "/api/v1/aulas/" + aula + "/criterios",
                        Map.of("lancamentos", lancamentos), professorToken)
                        .andExpect(status().isNoContent());
            }
        }
    }

    private JsonNode item(JsonNode itens, UUID id) {
        for (JsonNode item : itens) {
            if (id.toString().equals(item.get("alunoId").asString())) {
                return item;
            }
        }
        throw new AssertionError("O aluno não apareceu no resultado");
    }

    private void assertCodigo(ResultActions response, String codigo) throws Exception {
        assertEquals(codigo, resposta(response).get("codigo").asString());
    }

    private JsonNode resposta(ResultActions response) throws Exception {
        return json.readTree(response.andReturn().getResponse().getContentAsString());
    }

    private byte[] pngValido() throws Exception {
        BufferedImage imagem = new BufferedImage(1, 1, BufferedImage.TYPE_INT_ARGB);
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(imagem, "png", png));
        return png.toByteArray();
    }

    private JsonNode respostaComStatus(ResultActions response, int esperado) throws Exception {
        var resultado = response.andReturn();
        JsonNode corpo = json.readTree(resultado.getResponse().getContentAsString());
        if (resultado.getResponse().getStatus() != esperado) {
            assertEquals(esperado, resultado.getResponse().getStatus(),
                    corpo.path("codigo").asString());
        }
        return corpo;
    }

    private ResultActions api(String method, String path, Object body, String token) throws Exception {
        MockHttpServletRequestBuilder request = switch (method) {
            case "GET" -> get(path);
            case "POST" -> post(path);
            case "PUT" -> put(path);
            case "PATCH" -> patch(path);
            case "DELETE" -> delete(path);
            default -> throw new IllegalArgumentException("Método HTTP não suportado");
        };
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    private void assertStatus(RequestSpec rota, String token, int esperado) throws Exception {
        int atual = api(rota.method(), rota.path(), rota.body(), token)
                .andReturn().getResponse().getStatus();
        assertEquals(esperado, atual, rota.method() + " " + rota.path());
    }

    private MvcResult executarComRollback(RequestSpec rota) {
        MvcResult resultado = new TransactionTemplate(transactionManager).execute(transaction -> {
            transaction.setRollbackOnly();
            try {
                return api(rota.method(), rota.path(), rota.body(), professorToken).andReturn();
            } catch (Exception exception) {
                throw new IllegalStateException("Falha ao testar a rota " + rota.path(), exception);
            }
        });
        return java.util.Objects.requireNonNull(resultado);
    }

    private record ApiStatus(int status, String body) {
    }

    private record RequestSpec(String method, String path, Object body) {
    }
}
