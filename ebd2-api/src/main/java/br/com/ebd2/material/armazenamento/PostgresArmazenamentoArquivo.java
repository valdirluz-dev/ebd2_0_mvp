package br.com.ebd2.material.armazenamento;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.armazenamento.domain.ArquivoEntity;
import br.com.ebd2.material.armazenamento.repository.ArquivoJpaRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PostgresArmazenamentoArquivo implements ArmazenamentoArquivo {

    private final ArquivoJpaRepository arquivos;

    public PostgresArmazenamentoArquivo(ArquivoJpaRepository arquivos) {
        this.arquivos = arquivos;
    }

    @Override
    @Transactional(transactionManager = "materiaisTransactionManager")
    public UUID salvar(TipoConteudo tipo, byte[] conteudo) {
        try {
            UUID id = UUID.randomUUID();
            String hash = sha256(conteudo);
            String contentType = switch (tipo) {
                case PDF -> "application/pdf";
                case PAGINA -> "text/html";
                case LINK -> throw new IllegalArgumentException(
                        "Conteúdo LINK não pode ser armazenado como arquivo");
            };
            arquivos.saveAndFlush(new ArquivoEntity(id, tipo, contentType, conteudo, hash));
            return id;
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    @Transactional(readOnly = true, transactionManager = "materiaisTransactionManager")
    public byte[] ler(UUID id) {
        try {
            return arquivos.findById(id).map(ArquivoEntity::getConteudo)
                    .orElseThrow(() -> new ArquivoNaoEncontradoException(id));
        } catch (ArquivoNaoEncontradoException exception) {
            throw new ArquivoNaoEncontradoException(id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    @Transactional(readOnly = true, transactionManager = "materiaisTransactionManager")
    public String lerHash(UUID id) {
        try {
            return arquivos.buscarHash(id).orElseThrow(() -> new ArquivoNaoEncontradoException(id));
        } catch (ArquivoNaoEncontradoException exception) {
            throw exception;
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    @Transactional(readOnly = true, transactionManager = "materiaisTransactionManager")
    public Map<UUID, Long> tamanhos(List<UUID> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        try {
            return arquivos.buscarTamanhos(ids).stream().collect(
                    java.util.stream.Collectors.toUnmodifiableMap(
                            ArquivoJpaRepository.TamanhoArquivoProjection::getId,
                            ArquivoJpaRepository.TamanhoArquivoProjection::getTamanhoBytes));
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    @Override
    @Transactional(transactionManager = "materiaisTransactionManager")
    public void excluir(UUID id) {
        try {
            arquivos.deleteById(id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    private String sha256(byte[] conteudo) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(conteudo);
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 não disponível", exception);
        }
    }
}
