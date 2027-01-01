package br.com.ebd2.imagem.service;

import java.io.IOException;
import java.net.URI;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagem;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagem.ImagemArmazenada;
import br.com.ebd2.imagem.armazenamento.ArmazenamentoImagemIndisponivelException;
import br.com.ebd2.imagem.repository.ImagemRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ImagemService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ImagemService.class);
    private static final int LIMITE_BYTES = 5 * 1024 * 1024;
    private static final int TAMANHO_URL_ID = 36;

    private final ArmazenamentoImagem armazenamento;
    private final ImagemRepository imagens;
    private final String apiUrlPublica;

    public ImagemService(
            ArmazenamentoImagem armazenamento,
            ImagemRepository imagens,
            @Value("${app.imagens.api-url-publica}") String apiUrlPublica) {
        this.armazenamento = armazenamento;
        this.imagens = imagens;
        this.apiUrlPublica = apiUrlPublica;
    }

    @PostConstruct
    void validarConfiguracao() {
        URI uri;
        try {
            uri = URI.create(apiUrlPublica);
        } catch (IllegalArgumentException exception) {
            throw configuracaoInvalida();
        }
        if (!uri.isAbsolute()
                || !("http".equalsIgnoreCase(uri.getScheme())
                        || "https".equalsIgnoreCase(uri.getScheme()))
                || uri.getHost() == null
                || uri.getQuery() != null
                || uri.getFragment() != null
                || apiUrlPublica.endsWith("/")
                || apiUrlPublica.length() + "/api/v1/imagens/".length() + TAMANHO_URL_ID > 255) {
            throw configuracaoInvalida();
        }
    }

    public String salvar(MultipartFile arquivo, UUID usuarioId) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw imagemInvalida();
        }
        if (arquivo.getSize() > LIMITE_BYTES) {
            throw imagemGrandeDemais();
        }

        byte[] conteudo;
        try {
            conteudo = arquivo.getBytes();
        } catch (IOException exception) {
            throw imagemInvalida();
        }
        if (conteudo.length > LIMITE_BYTES) {
            throw imagemGrandeDemais();
        }

        String contentType = identificarTipo(conteudo);
        UUID id = UUID.randomUUID();
        armazenamento.salvar(id, contentType, conteudo, usuarioId);
        return apiUrlPublica + "/api/v1/imagens/" + id;
    }

    public ImagemArmazenada ler(UUID id) {
        return armazenamento.ler(id);
    }

    public void liberar(String url) {
        UUID id = idProprio(url);
        if (id == null) {
            return;
        }
        if (TransactionSynchronizationManager.isActualTransactionActive()
                && TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    liberarAgora(url, id);
                }
            });
        } else {
            liberarAgora(url, id);
        }
    }

    public void descartar(String url) {
        UUID id = idProprio(url);
        if (id != null) {
            armazenamento.excluir(id);
        }
    }

    public void validarUrlImagem(String url) {
        if (url == null) {
            return;
        }
        UUID id = idProprio(url);
        if (id != null) {
            if (!armazenamento.existe(id)) {
                throw urlImagemInvalida();
            }
            return;
        }
        URI uri;
        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException exception) {
            throw urlImagemInvalida();
        }
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null) {
            throw urlImagemInvalida();
        }
    }

    private void liberarAgora(String url, UUID id) {
        try {
            if (!imagens.urlEmUso(url)) {
                armazenamento.excluir(id);
            }
        } catch (DataAccessException | ArmazenamentoImagemIndisponivelException exception) {
            LOGGER.warn("Não foi possível liberar imagem antiga; ela permanecerá para reconciliação",
                    exception);
        }
    }

    private UUID idProprio(String url) {
        String prefixo = apiUrlPublica + "/api/v1/imagens/";
        if (url == null || !url.startsWith(prefixo)) {
            return null;
        }
        try {
            UUID id = UUID.fromString(url.substring(prefixo.length()));
            return url.equals(prefixo + id) ? id : null;
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private String identificarTipo(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                && (bytes[4] & 0xFF) == 0x0D && (bytes[5] & 0xFF) == 0x0A
                && (bytes[6] & 0xFF) == 0x1A && (bytes[7] & 0xFF) == 0x0A) {
            return "image/png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        throw imagemInvalida();
    }

    private ErroApiException imagemGrandeDemais() {
        return new ErroApiException(HttpStatus.PAYLOAD_TOO_LARGE,
                "IMAGEM_GRANDE_DEMAIS", "A imagem excede o limite de 5 MB");
    }

    private ErroApiException imagemInvalida() {
        return new ErroApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "IMAGEM_INVALIDA", "O arquivo não é uma imagem JPEG, PNG ou WebP válida");
    }

    private IllegalStateException configuracaoInvalida() {
        return new IllegalStateException(
                "API_URL_PUBLICA deve ser uma URL HTTP(S) sem barra final e permitir URLs de imagem com até 255 caracteres");
    }

    private ErroApiException urlImagemInvalida() {
        return new ErroApiException(HttpStatus.BAD_REQUEST,
                "VALIDACAO", "A imagem deve usar HTTPS ou uma URL de imagem armazenada pela API");
    }
}
