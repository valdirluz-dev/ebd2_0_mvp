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
    private static final List<String> CORES_VALIDADAS =
            List.of("primary", "background", "surface", "text");
    private static final List<String> MODOS = List.of("light", "dark");

    public Manifesto validar(JsonNode manifesto) {
        exigir(manifesto != null && manifesto.isObject(), "O manifesto deve ser um objeto JSON");
        String slug = texto(manifesto, "id");
        exigir(SLUG.matcher(slug).matches(), "O id do manifesto deve ser um slug válido");
        String nome = texto(manifesto, "nome");
        exigir(nome.length() <= 100, "O nome do manifesto excede 100 caracteres");
        JsonNode versaoNode = manifesto.get("versao");
        exigir(versaoNode != null && versaoNode.isIntegralNumber()
                && versaoNode.intValue() > 0, "A versão do manifesto deve ser um inteiro positivo");

        // A apresentação (cores, assets, modos) pertence ao frontend, que resolve o tema pela chave.
        // Estes blocos são opcionais e, quando enviados, continuam sendo validados por segurança.
        JsonNode cores = manifesto.get("cores");
        if (cores != null) {
            exigir(cores.isObject(), "O campo cores deve ser um objeto");
            validarPaletaOpcional(cores.get("light"), "light");
            validarPaletaOpcional(cores.get("dark"), "dark");
        }

        JsonNode assets = manifesto.get("assets");
        if (assets != null) {
            exigir(assets.isObject(), "O campo assets deve ser um objeto");
            for (String nomeAsset : assets.propertyNames()) {
                String valor = texto(assets, nomeAsset);
                exigir(caminhoAssetValido(valor), "O asset " + nomeAsset + " deve ser um caminho válido");
            }
        }

        JsonNode modos = manifesto.get("modos");
        if (modos != null) {
            exigir(modos.isArray() && !modos.isEmpty(), "O campo modos deve ser uma lista não vazia");
            for (JsonNode modo : modos) {
                exigir(modo.isTextual() && MODOS.contains(modo.stringValue()),
                        "Os modos suportados devem ser light ou dark");
            }
        }

        validarObjetoOpcional(manifesto, "tipografia");
        validarObjetoOpcional(manifesto, "componentes");
        validarObjetoOpcional(manifesto, "variantes");
        validarObjetoOpcional(manifesto, "icones");

        return new Manifesto(slug, versaoNode.intValue());
    }

    private void validarPaletaOpcional(JsonNode paleta, String modo) {
        if (paleta == null) {
            return;
        }
        exigir(paleta.isObject(), "A paleta " + modo + " deve ser um objeto");
        for (String nomeCor : CORES_VALIDADAS) {
            if (paleta.get(nomeCor) == null) {
                continue;
            }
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
