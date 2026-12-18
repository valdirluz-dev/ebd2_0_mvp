package br.com.ebd2.material.armazenamento;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class ReconciliacaoArquivosService {

    private final JdbcTemplate principalJdbc;
    private final JdbcTemplate materiaisJdbc;
    private final ArmazenamentoArquivo armazenamento;

    public ReconciliacaoArquivosService(
            JdbcTemplate principalJdbc,
            @Qualifier("materiaisJdbcTemplate") JdbcTemplate materiaisJdbc,
            ArmazenamentoArquivo armazenamento) {
        this.principalJdbc = principalJdbc;
        this.materiaisJdbc = materiaisJdbc;
        this.armazenamento = armazenamento;
    }

    public List<UUID> listarOrfaos() {
        List<UUID> ids = materiaisJdbc.queryForList("SELECT id FROM arquivo", UUID.class);
        return ids.stream()
                .filter(id -> !principalJdbc.queryForObject(
                        "SELECT EXISTS(SELECT 1 FROM material WHERE arquivo_id = ?)",
                        Boolean.class,
                        id))
                .toList();
    }

    public int removerOrfaos() {
        int removidos = 0;
        for (UUID id : listarOrfaos()) {
            try {
                armazenamento.excluir(id);
                removidos++;
            } catch (RuntimeException exception) {
                // Melhor esforço: um arquivo individual não bloqueia os demais.
            }
        }
        return removidos;
    }
}
