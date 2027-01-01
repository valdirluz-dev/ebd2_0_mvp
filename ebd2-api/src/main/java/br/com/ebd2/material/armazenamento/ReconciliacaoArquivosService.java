package br.com.ebd2.material.armazenamento;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.material.armazenamento.domain.ArquivoEntity;
import br.com.ebd2.material.armazenamento.repository.ArquivoJpaRepository;
import br.com.ebd2.material.repository.MaterialRepository;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

@Service
public class ReconciliacaoArquivosService {

    private final MaterialRepository materiais;
    private final ArquivoJpaRepository arquivos;
    private final ArmazenamentoArquivo armazenamento;

    public ReconciliacaoArquivosService(
            MaterialRepository materiais,
            ArquivoJpaRepository arquivos,
            ArmazenamentoArquivo armazenamento) {
        this.materiais = materiais;
        this.arquivos = arquivos;
        this.armazenamento = armazenamento;
    }

    public List<UUID> listarOrfaos() {
        try {
            List<UUID> ids = arquivos.buscarIds();
            return ids.stream().filter(id -> !materiais.existeReferenciaArquivo(id)).toList();
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
    }

    public int removerOrfaos() {
        int removidos = 0;
        for (UUID id : listarOrfaos()) {
            armazenamento.excluir(id);
            removidos++;
        }
        return removidos;
    }
}
