package br.com.ebd2.sugestao.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.domain.MensagemSugestao;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MensagemSugestaoRepository extends JpaRepository<MensagemSugestao, UUID> {

    @Query("""
            select m from MensagemSugestao m
             where (:caso is null
                    or (:caso = 'ACIMA_MEDIA' and m.chaveCombinacao = 'ACIMA_MEDIA')
                    or (:caso = 'ABAIXO_MEDIA' and m.chaveCombinacao like 'ABAIXO_MEDIA:%'))
               and (:chaveGrupo is null or m.chaveCombinacao = :chaveGrupo)
               and (:ativa is null or m.ativa = :ativa)
             order by m.createdAt desc, m.id
            """)
    List<MensagemSugestao> listar(@Param("caso") String caso,
            @Param("chaveGrupo") String chaveGrupo,
            @Param("ativa") Boolean ativa, Pageable pageable);

    @Query("""
            select count(m) from MensagemSugestao m
             where (:caso is null
                    or (:caso = 'ACIMA_MEDIA' and m.chaveCombinacao = 'ACIMA_MEDIA')
                    or (:caso = 'ABAIXO_MEDIA' and m.chaveCombinacao like 'ABAIXO_MEDIA:%'))
               and (:chaveGrupo is null or m.chaveCombinacao = :chaveGrupo)
               and (:ativa is null or m.ativa = :ativa)
            """)
    long contar(@Param("caso") String caso,
            @Param("chaveGrupo") String chaveGrupo, @Param("ativa") Boolean ativa);

    @Query(value = """
            select texto
              from mensagem_sugestao
             where chave_combinacao = :chave and ativa = true
             order by random()
             limit 1
            """, nativeQuery = true)
    Optional<String> buscarTextoAtivoAleatorioPorChave(@Param("chave") String chave);

    default Optional<String> buscarTextoAtivoAleatorio(CasoSugestao caso, CriterioGrupo grupo) {
        String chave = caso == CasoSugestao.ACIMA_MEDIA
                ? "ACIMA_MEDIA"
                : "ABAIXO_MEDIA:" + grupo.name();
        return buscarTextoAtivoAleatorioPorChave(chave);
    }
}
