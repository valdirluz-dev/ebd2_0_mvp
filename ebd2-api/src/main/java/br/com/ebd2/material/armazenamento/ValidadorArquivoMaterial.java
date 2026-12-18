package br.com.ebd2.material.armazenamento;

import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import br.com.ebd2.comum.web.ErroApiException;

@Component
public class ValidadorArquivoMaterial {

    public static final int LIMITE_PDF_BYTES = 10 * 1024 * 1024;
    public static final int LIMITE_PAGINA_BYTES = 2 * 1024 * 1024;

    public void validarPdf(byte[] conteudo) {
        if (conteudo.length > LIMITE_PDF_BYTES) {
            throw arquivoGrandeDemais("O PDF excede o limite de 10 MB");
        }
        if (conteudo.length < 5
                || conteudo[0] != '%' || conteudo[1] != 'P'
                || conteudo[2] != 'D' || conteudo[3] != 'F'
                || conteudo[4] != '-') {
            throw arquivoInvalido("O arquivo não é um PDF válido");
        }
    }

    public void validarPagina(byte[] conteudo) {
        if (conteudo.length > LIMITE_PAGINA_BYTES) {
            throw arquivoGrandeDemais("A página HTML excede o limite de 2 MB");
        }
        try {
            StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(conteudo));
        } catch (CharacterCodingException exception) {
            throw arquivoInvalido("A página HTML deve estar em UTF-8 válido");
        }
    }

    private ErroApiException arquivoGrandeDemais(String mensagem) {
        return new ErroApiException(HttpStatus.PAYLOAD_TOO_LARGE, "ARQUIVO_GRANDE_DEMAIS", mensagem);
    }

    private ErroApiException arquivoInvalido(String mensagem) {
        return new ErroApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "ARQUIVO_INVALIDO", mensagem);
    }
}
