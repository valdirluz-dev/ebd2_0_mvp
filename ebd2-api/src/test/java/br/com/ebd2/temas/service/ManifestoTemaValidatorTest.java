package br.com.ebd2.temas.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import br.com.ebd2.comum.web.ErroApiException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

class ManifestoTemaValidatorTest {

    private final ManifestoTemaValidator validator = new ManifestoTemaValidator();
    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void aceitaManifestoComPaletasLightDarkEAssetsPrincipais() {
        ManifestoTemaValidator.Manifesto manifesto = validator.validar(json("""
                {
                  "id": "cyber_neon",
                  "nome": "Cyber Neon",
                  "versao": 1,
                  "cores": {
                    "light": {"primary":"#7545D6","background":"#F5F0FF","surface":"#FFFFFF","text":"#24163D"},
                    "dark": {"primary":"#B58AFF","background":"#100B1B","surface":"#211631","text":"#F5EDFF"}
                  },
                  "assets": {
                    "wallpaper": "/themes/cyber/wallpaper.webp",
                    "rankingBackground": "/themes/cyber/ranking.webp",
                    "avatarFrame": "/themes/cyber/avatar-frame.webp",
                    "rankingFrame": "/themes/cyber/ranking-frame.webp",
                    "loginBackground": "/themes/cyber/login.webp"
                  },
                  "tipografia": {"familia": "Inter"},
                  "componentes": {"botoes": "neon"},
                  "variantes": {"layout": "compact"},
                  "icones": {"inicio": "/themes/cyber/home.svg"}
                }
                """));

        assertEquals("cyber_neon", manifesto.slug());
        assertEquals(1, manifesto.versao());
    }

    @Test
    void rejeitaPaletaComCorInvalida() {
        JsonNode manifesto = json("""
                {
                  "id":"cyber_neon","nome":"Cyber Neon","versao":1,
                  "cores":{
                    "light":{"primary":"javascript:alert(1)","background":"#F5F0FF","surface":"#FFFFFF","text":"#24163D"},
                    "dark":{"primary":"#B58AFF","background":"#100B1B","surface":"#211631","text":"#F5EDFF"}
                  },
                  "assets":{
                    "wallpaper":"/themes/wallpaper.webp",
                    "rankingBackground":"/themes/ranking.webp",
                    "avatarFrame":"/themes/avatar.webp",
                    "rankingFrame":"/themes/frame.webp",
                    "loginBackground":"/themes/login.webp"
                  }
                }
                """);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> validator.validar(manifesto));

        assertEquals("MANIFESTO_INVALIDO", erro.codigo());
    }

    @Test
    void rejeitaAssetComCaminhoQueSaiDaPastaPublica() {
        JsonNode manifesto = json("""
                {
                  "id":"cyber_neon","nome":"Cyber Neon","versao":1,
                  "cores":{
                    "light":{"primary":"#7545D6","background":"#F5F0FF","surface":"#FFFFFF","text":"#24163D"},
                    "dark":{"primary":"#B58AFF","background":"#100B1B","surface":"#211631","text":"#F5EDFF"}
                  },
                  "assets":{
                    "wallpaper":"/themes/../private.webp",
                    "rankingBackground":"/themes/ranking.webp",
                    "avatarFrame":"/themes/avatar.webp",
                    "rankingFrame":"/themes/frame.webp",
                    "loginBackground":"/themes/login.webp"
                  }
                }
                """);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> validator.validar(manifesto));

        assertEquals("MANIFESTO_INVALIDO", erro.codigo());
    }

    @Test
    void aceitaManifestoMinimoSemApresentacaoVisual() {
        ManifestoTemaValidator.Manifesto manifesto = validator.validar(json("""
                {"id": "promessa_estrelas", "nome": "Promessa das Estrelas", "versao": 1}
                """));

        assertEquals("promessa_estrelas", manifesto.slug());
        assertEquals(1, manifesto.versao());
    }

    @Test
    void aceitaManifestoDeUmUnicoModoComPaletaParcial() {
        ManifestoTemaValidator.Manifesto manifesto = validator.validar(json("""
                {
                  "id": "noite", "nome": "Noite", "versao": 2,
                  "modos": ["dark"],
                  "cores": {"dark": {"primary": "#C09BFF"}}
                }
                """));

        assertEquals("noite", manifesto.slug());
        assertEquals(2, manifesto.versao());
    }

    @Test
    void rejeitaModoDeAparenciaDesconhecido() {
        JsonNode manifesto = json("""
                {"id": "noite", "nome": "Noite", "versao": 1, "modos": ["sepia"]}
                """);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> validator.validar(manifesto));

        assertEquals("MANIFESTO_INVALIDO", erro.codigo());
    }

    @Test
    void continuaRejeitandoManifestoSemIdentificacao() {
        JsonNode manifesto = json("""
                {"nome": "Sem id", "versao": 1}
                """);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> validator.validar(manifesto));

        assertEquals("MANIFESTO_INVALIDO", erro.codigo());
    }

    private JsonNode json(String body) {
        return json.readTree(body);
    }
}
