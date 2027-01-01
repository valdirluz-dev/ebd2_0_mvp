package br.com.ebd2.temas.service;

import java.util.List;
import java.util.regex.Pattern;

import br.com.ebd2.comum.web.ErroApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

@Component
public class ManifestoTemaValidator {

    private static final Pattern SLUG = Pattern.compile("[a-z0-9][a-z0-9_-]{0,79}");
    private static final Pattern COR = Pattern.compile("#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?");
    private static final List<String> CORES_OBRIGATORIAS =
            List.of("primary", "background", "surface", "text");
    private static final List<String> ASSETS_OBRIGATORIOS =
            List.of("wallpaper", "rankingBackground", "avatarFrame", "rankingFrame", "loginBackground");

    public Manifesto validar(JsonNode manifesto) {
        exigir(manifesto != null && manifesto.isObject(), "O manifesto deve ser um objeto JSON");
        String slug = texto(manifesto, "id");
        exigir(SLUG.matcher(slug).matches(), "O id do manifesto deve ser um slug válido");
        String nome = texto(manifesto, "nome");
        exigir(nome.length() <= 100, "O nome do manifesto excede 100 caracteres");
        JsonNode versaoNode = manifesto.get("versao");
        exigir(versaoNode != null && versaoNode.isIntegralNumber()
                && versaoNode.intValue() > 0, "A versão do manifesto deve ser um inteiro positivo");

        JsonNode cores = manifesto.get("cores");
        exigir(cores != null && cores.isObject(), "O manifesto precisa conter cores");
        validarPaleta(cores.get("light"), "light");
        validarPaleta(cores.get("dark"), "dark");

        JsonNode assets = manifesto.get("assets");
        exigir(assets != null && assets.isObject(), "O manifesto precisa conter assets");
        for (String nomeAsset : ASSETS_OBRIGATORIOS) {
            String valor = texto(assets, nomeAsset);
            exigir(caminhoAssetValido(valor), "O asset " + nomeAsset + " deve ser um caminho válido");
        }

        validarObjetoOpcional(manifesto, "tipografia");
        validarObjetoOpcional(manifesto, "componentes");
        validarObjetoOpcional(manifesto, "variantes");
        validarObjetoOpcional(manifesto, "icones");

        return new Manifesto(slug, versaoNode.intValue());
    }

    private void validarPaleta(JsonNode paleta, String modo) {
        exigir(paleta != null && paleta.isObject(),
                "A paleta " + modo + " deve ser um objeto");
        for (String nomeCor : CORES_OBRIGATORIAS) {
            String valor = texto(paleta, nomeCor);
            exigir(COR.matcher(valor).matches(),
                    "A cor " + modo + "." + nomeCor + " deve estar em hexadecimal");
        }
    }

    private void validarObjetoOpcional(JsonNode manifesto, String campo) {
        JsonNode valor = manifesto.get(campo);
        exigir(valor == null || valor.isObject(), "O campo " + campo + " deve ser um objeto");
    }

    private String texto(JsonNode objeto, String campo) {
        JsonNode valor = objeto.get(campo);
        exigir(valor != null && valor.isTextual() && !valor.stringValue().isBlank(),
                "O campo " + campo + " é obrigatório e deve ser texto");
        return valor.stringValue().strip();
    }

    private boolean caminhoAssetValido(String valor) {
        if (valor.startsWith("/") && !valor.startsWith("//")) {
            return !valor.contains("..");
        }
        try {
            java.net.URI uri = java.net.URI.create(valor);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null;
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }

    private void exigir(boolean condicao, String mensagem) {
        if (!condicao) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "MANIFESTO_INVALIDO", mensagem);
        }
    }

    public record Manifesto(String slug, int versao) {
    }
}
