package br.com.ebd2.material.armazenamento;

import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class ReconciliacaoArquivosService {

    private final JdbcTemplate principalJdbc;
    private final JdbcTemplate materiaisJdbc;
    private final ArmazenamentoArquivo armazenamento;

    public ReconciliacaoArquivosService(
            @Qualifier("jdbcTemplate") JdbcTemplate principalJdbc,
            @Qualifier("materiaisJdbcTemplate") JdbcTemplate materiaisJdbc,
            ArmazenamentoArquivo armazenamento) {
        this.principalJdbc = principalJdbc;
        this.materiaisJdbc = materiaisJdbc;
        this.armazenamento = armazenamento;
    }

    public List<UUID> listarOrfaos() {
        List<UUID> ids;
        try {
            ids = materiaisJdbc.queryForList("SELECT id FROM arquivo", UUID.class);
        } catch (DataAccessException exception) {
            throw new ArmazenamentoIndisponivelException(exception);
        }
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
            armazenamento.excluir(id);
            removidos++;
        }
        return removidos;
    }
}
