package br.com.ebd2.loja.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.loja.dto.AcessoLojaResponse;
import br.com.ebd2.loja.repository.LojaAcessoRepository;
import br.com.ebd2.loja.repository.LojaAcessoRepository.AulaDaSemana;
import br.com.ebd2.loja.repository.LojaAcessoRepository.FrequenciaDaSemana;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AcessoLojaService {

    private static final ZoneId RECIFE = ZoneId.of("America/Recife");

    private final LojaAcessoRepository repository;

    public AcessoLojaService(LojaAcessoRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public AcessoLojaResponse consultar(String alunoReferencia) {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw new ErroApiException(HttpStatus.UNAUTHORIZED,
                    "TOKEN_AUSENTE_OU_INVALIDO", "Autenticação necessária");
        }

        UUID alunoId;
        if ("me".equalsIgnoreCase(alunoReferencia)) {
            alunoId = usuario.id();
        } else {
            try {
                alunoId = UUID.fromString(alunoReferencia);
            } catch (IllegalArgumentException exception) {
                throw new ErroApiException(HttpStatus.NOT_FOUND,
                        "NAO_ENCONTRADO", "Aluno não encontrado");
            }
            if ("ALUNO".equals(usuario.perfil()) && !usuario.id().equals(alunoId)) {
                throw new ErroApiException(HttpStatus.FORBIDDEN,
                        "SEM_PERMISSAO", "O aluno só pode consultar o próprio acesso");
            }
        }

        if (!repository.existeAluno(alunoId)) {
            throw new ErroApiException(HttpStatus.NOT_FOUND,
                    "NAO_ENCONTRADO", "Aluno não encontrado");
        }
        return calcularAcesso(alunoId, LocalDate.now(RECIFE));
    }

    @Transactional(readOnly = true)
    public AcessoLojaResponse calcularAcesso(UUID alunoId, LocalDate hoje) {
        LocalDate semanaInicio = hoje.minusDays(hoje.getDayOfWeek().getValue() % 7);
        LocalDate semanaFim = semanaInicio.plusDays(6);

        List<AulaDaSemana> aulas = repository.listarAulasDaSemana(semanaInicio);
        List<AulaDaSemana> ebdsAtivas = aulas.stream()
                .filter(aula -> "EBD".equals(aula.tipo()) && "ATIVA".equals(aula.status()))
                .toList();
        List<AulaDaSemana> doutrinasAtivas = aulas.stream()
                .filter(aula -> "DOUTRINA".equals(aula.tipo()) && "ATIVA".equals(aula.status()))
                .toList();

        if (ebdsAtivas.isEmpty() || doutrinasAtivas.isEmpty()) {
            return new AcessoLojaResponse(false, "SEM_EBD_NA_SEMANA",
                    semanaInicio, semanaFim);
        }

        List<UUID> aulasObrigatorias = java.util.stream.Stream.concat(
                        ebdsAtivas.stream(), doutrinasAtivas.stream())
                .map(AulaDaSemana::id)
                .toList();
        Map<UUID, String> situacoes = repository
                .listarSituacoesFrequencia(alunoId, aulasObrigatorias)
                .stream()
                .collect(Collectors.toMap(
                        FrequenciaDaSemana::aulaId,
                        FrequenciaDaSemana::situacao,
                        (primeira, segunda) -> segunda));

        boolean frequenciaCompleta = aulasObrigatorias.stream()
                .allMatch(aulaId -> {
                    String situacao = situacoes.get(aulaId);
                    return "P".equals(situacao) || "FJ".equals(situacao);
                });

        if (!frequenciaCompleta) {
            return new AcessoLojaResponse(false, "FALTA_EBD",
                    semanaInicio, semanaFim);
        }
        return new AcessoLojaResponse(true, null, semanaInicio, semanaFim);
    }
}
