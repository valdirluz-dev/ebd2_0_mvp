package br.com.ebd2.badge.service;

import java.util.UUID;

import br.com.ebd2.badge.repository.BadgeRepository;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.ranking.service.RankingService;
import org.springframework.stereotype.Service;

@Service
public class BadgeAutomaticoService {

    private final BadgeRepository badges;
    private final RankingService ranking;
    private final ParametroService parametros;

    public BadgeAutomaticoService(BadgeRepository badges, RankingService ranking,
            ParametroService parametros) {
        this.badges = badges;
        this.ranking = ranking;
        this.parametros = parametros;
    }

    public void concederPorCodigo(UUID alunoId, String codigo) {
        badges.concederPorCodigo(alunoId, codigo);
    }

    public void avaliarAcimaDaMedia(UUID alunoId) {
        var desempenho = ranking.desempenho(alunoId, "TRIMESTRE_ATUAL");
        int aulasMinimas = parametros == null
                ? ParametroService.padrao("BADGE_ACIMA_MEDIA_AULAS_MIN")
                : parametros.obter("BADGE_ACIMA_MEDIA_AULAS_MIN");
        if (desempenho.acimaDaMediaEmTodos()
                && desempenho.frequencia().presencas() >= aulasMinimas) {
            concederPorCodigo(alunoId, "ALUNO_ACIMA_DA_MEDIA");
        }
    }
}
