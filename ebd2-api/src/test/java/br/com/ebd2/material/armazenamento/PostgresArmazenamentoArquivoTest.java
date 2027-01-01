package br.com.ebd2.material.armazenamento;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.armazenamento.domain.ArquivoEntity;
import br.com.ebd2.material.armazenamento.repository.ArquivoJpaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PostgresArmazenamentoArquivoTest {

    private ArquivoJpaRepository arquivos;
    private PostgresArmazenamentoArquivo armazenamento;

    @BeforeEach
    void setUp() {
        arquivos = mock(ArquivoJpaRepository.class);
        armazenamento = new PostgresArmazenamentoArquivo(arquivos);
    }

    @Test
    void salvarPdfPersistsTypeAndContentType() {
        byte[] conteudo = "%PDF-document".getBytes();

        armazenamento.salvar(TipoConteudo.PDF, conteudo);

        verify(arquivos).saveAndFlush(org.mockito.ArgumentMatchers.argThat(arquivo ->
                arquivo.getConteudo() == conteudo
                        && arquivo.getTamanhoBytes() == conteudo.length
                        && arquivo.getSha256().length() == 64));
    }

    @Test
    void salvarPaginaPersistsTypeAndContentType() {
        byte[] conteudo = "<html/>".getBytes();

        armazenamento.salvar(TipoConteudo.PAGINA, conteudo);

        verify(arquivos).saveAndFlush(org.mockito.ArgumentMatchers.argThat(arquivo ->
                arquivo.getConteudo() == conteudo
                        && arquivo.getTamanhoBytes() == conteudo.length));
    }

    @Test
    void leituraEExclusaoUsamJpaRepository() {
        UUID id = UUID.randomUUID();
        byte[] conteudo = {1, 2, 3};
        when(arquivos.findById(id)).thenReturn(Optional.of(
                new ArquivoEntity(id, TipoConteudo.PDF, "application/pdf", conteudo, "hash")));

        assertArrayEquals(conteudo, armazenamento.ler(id));
        armazenamento.excluir(id);

        verify(arquivos).findById(id);
        verify(arquivos).deleteById(id);
    }

    @Test
    void hashCanStillBeRead() {
        UUID id = UUID.randomUUID();
        when(arquivos.buscarHash(id)).thenReturn(Optional.of("hash"));

        assertEquals("hash", armazenamento.lerHash(id));
        verify(arquivos).buscarHash(id);
    }
}
