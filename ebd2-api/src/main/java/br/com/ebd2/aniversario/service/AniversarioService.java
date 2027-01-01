package br.com.ebd2.aniversario.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

import br.com.ebd2.aniversario.dto.AniversarioResponse;
import br.com.ebd2.aniversario.repository.AniversarioRepository;
import br.com.ebd2.aniversario.repository.AniversarioRepository.AlunoAniversario;
import br.com.ebd2.aniversario.repository.AniversarioRepository.PeriodoAniversario;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.notificacao.service.NotificacaoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AniversarioService {

    private static final ZoneId RECIFE = ZoneId.of("America/Recife");
    private static final AniversarioResponse NAO_RESGATOU =
            new AniversarioResponse(false, 0, null);

    private final AniversarioRepository repository;
    private final ParametroService parametros;
    private final NotificacaoService notificacoes;
    private final Clock clock;

    @Autowired
    public AniversarioService(AniversarioRepository repository,
            ParametroService parametros, NotificacaoService notificacoes, Clock clock) {
        this.repository = repository;
        this.parametros = parametros;
        this.notificacoes = notificacoes;
        this.clock = clock;
    }

    public AniversarioService(AniversarioRepository repository,
            ParametroService parametros, NotificacaoService notificacoes) {
        this(repository, parametros, notificacoes, Clock.systemUTC());
    }

    @Transactional
    public AniversarioResponse resgatar() {
        UUID alunoId = UsuarioLogado.idOuNulo();
        if (alunoId == null) {
            return NAO_RESGATOU;
        }
        return resgatar(alunoId);
    }

    @Transactional
    public AniversarioResponse resgatar(UUID alunoId) {
        LocalDate hoje = LocalDate.now(clock.withZone(RECIFE));
        AlunoAniversario aluno = repository.bloquearAluno(alunoId).orElse(null);
        if (aluno == null || !aluno.ativo() || aluno.nascimento() == null
                || !nascimentoHoje(aluno.nascimento(), hoje)) {
            return NAO_RESGATOU;
        }

        PeriodoAniversario trimestre = repository.buscarTrimestre(hoje).orElse(null);
        if (trimestre == null || trimestre.encerrado()) {
            return NAO_RESGATOU;
        }
        if (repository.jaResgatou(alunoId, hoje.getYear())) {
            return NAO_RESGATOU;
        }

        int valor = repository.estaNoTop3(alunoId)
                ? parametros.obter("DRACMAS_ANIVERSARIO_TOP3")
                : parametros.obter("DRACMAS_ANIVERSARIO");
        UUID lancamentoId;
        try {
            lancamentoId = repository.inserirLancamento(
                    alunoId, trimestre.id(), hoje.getYear(), valor);
        } catch (DataIntegrityViolationException ignored) {
            return NAO_RESGATOU;
        }

        var versiculo = repository.versiculoAleatorio().orElse(null);
        notificacoes.notificar(alunoId, "DRACMAS", "Presente de aniversário",
                "+" + valor + ": presente de aniversário", "DRACMAS", lancamentoId);
        return new AniversarioResponse(true, valor, versiculo);
    }

    static boolean nascimentoHoje(LocalDate nascimento, LocalDate hoje) {
        if (nascimento.getMonthValue() == 2 && nascimento.getDayOfMonth() == 29
                && hoje.getMonthValue() == 2 && hoje.getDayOfMonth() == 28
                && !hoje.isLeapYear()) {
            return true;
        }
        return nascimento.getMonthValue() == hoje.getMonthValue()
                && nascimento.getDayOfMonth() == hoje.getDayOfMonth();
    }
}
