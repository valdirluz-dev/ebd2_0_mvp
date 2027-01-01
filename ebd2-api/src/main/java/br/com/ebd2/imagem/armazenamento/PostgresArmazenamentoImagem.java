package br.com.ebd2.imagem.armazenamento;

import java.util.UUID;

import br.com.ebd2.imagem.armazenamento.domain.ImagemEntity;
import br.com.ebd2.imagem.armazenamento.repository.ImagemJpaRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Repository;

@Repository
public class PostgresArmazenamentoImagem implements ArmazenamentoImagem {

    private final ImagemJpaRepository imagens;

    public PostgresArmazenamentoImagem(ImagemJpaRepository imagens) {
        this.imagens = imagens;
    }

    @Override
    public void salvar(UUID id, String contentType, byte[] conteudo, UUID enviadoPor) {
        try {
            imagens.saveAndFlush(new ImagemEntity(id, contentType, conteudo, enviadoPor));
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }

    @Override
    public ImagemArmazenada ler(UUID id) {
        try {
            return imagens.findById(id)
                    .map(imagem -> new ImagemArmazenada(
                            imagem.getContentType(), imagem.getConteudo()))
                    .orElseThrow(ImagemNaoEncontradaException::new);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }

    @Override
    public boolean existe(UUID id) {
        try {
            return imagens.existsById(id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }

    @Override
    public void excluir(UUID id) {
        try {
            imagens.deleteById(id);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoImagemIndisponivelException(exception);
        }
    }
}
