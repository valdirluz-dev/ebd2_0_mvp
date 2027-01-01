package br.com.ebd2.aniversario.repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.aniversario.domain.LancamentoAniversario;
import br.com.ebd2.aniversario.dto.AniversarioResponse.VersiculoAniversario;
import org.springframework.stereotype.Repository;

@Repository
public class AniversarioRepository {

    private static final String ALUNO = "ALUNO";
    private static final String ANIVERSARIO = "ANIVERSARIO";

    private final AlunoAniversarioJpaRepository alunos;
    private final PeriodoAniversarioJpaRepository periodos;
    private final LancamentoAniversarioJpaRepository lancamentos;
    private final VersiculoAleatorioJpaRepository versiculos;

    public AniversarioRepository(AlunoAniversarioJpaRepository alunos,
            PeriodoAniversarioJpaRepository periodos,
            LancamentoAniversarioJpaRepository lancamentos,
            VersiculoAleatorioJpaRepository versiculos) {
        this.alunos = alunos;
        this.periodos = periodos;
        this.lancamentos = lancamentos;
        this.versiculos = versiculos;
    }

    public Optional<AlunoAniversario> bloquearAluno(UUID alunoId) {
        return alunos.findAlunoForUpdate(alunoId)
                .map(aluno -> new AlunoAniversario(
                        aluno.getId(), aluno.getDataNascimento(), aluno.isAtivo(),
                        aluno.getSaldoDracmas()));
    }

    public Optional<PeriodoAniversario> buscarTrimestre(LocalDate hoje) {
        return periodos
                .findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
                        "TRIMESTRE", hoje, hoje)
                .map(periodo -> new PeriodoAniversario(periodo.getId(), periodo.isEncerrado()));
    }

    public boolean jaResgatou(UUID alunoId, int ano) {
        return lancamentos.existsByAlunoIdAndOrigemAndAnoAniversario(
                alunoId, ANIVERSARIO, (short) ano);
    }

    public boolean estaNoTop3(AlunoAniversario aluno) {
        return alunos.countByPerfilAndAtivoTrueAndSaldoDracmasGreaterThan(
                ALUNO, aluno.saldoDracmas()) < 3;
    }

    public UUID inserirLancamento(UUID alunoId, UUID trimestreId, int ano, int valor) {
        LancamentoAniversario lancamento = new LancamentoAniversario(
                UUID.randomUUID(), alunoId, trimestreId, ano, valor);
        return lancamentos.saveAndFlush(lancamento).getId();
    }

    public Optional<VersiculoAniversario> versiculoAleatorio() {
        return versiculos.findRandomVerse()
                .map(versiculo -> new VersiculoAniversario(
                        versiculo.getReferencia(), versiculo.getTexto()));
    }

    public record AlunoAniversario(
            UUID id, LocalDate nascimento, boolean ativo, int saldoDracmas) {
    }

    public record PeriodoAniversario(UUID id, boolean encerrado) {
    }
}
