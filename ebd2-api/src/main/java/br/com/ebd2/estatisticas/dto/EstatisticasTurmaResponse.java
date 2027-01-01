package br.com.ebd2.estatisticas.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.sugestao.CriterioGrupo;

public record EstatisticasTurmaResponse(
        List<FrequenciaPorAula> frequenciaPorAula,
        List<DracmasPorCriterio> dracmasPorCriterio,
        List<Evolucao> evolucao,
        List<AlunoResumo> ausentes,
        List<AlunoResumo> inativos) {

    public record FrequenciaPorAula(UUID aulaId, LocalDate data, int presentes, int total) {
    }

    public record DracmasPorCriterio(CriterioGrupo grupo, long dracmas) {
    }

    public record Evolucao(LocalDate semana, long dracmas) {
    }

    public record AlunoResumo(UUID alunoId, String nomeUsuario) {
    }
}
