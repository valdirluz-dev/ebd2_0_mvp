package br.com.ebd2.calendario.repository;

import java.util.List;

import br.com.ebd2.calendario.domain.SemestreCalendarioView;
import br.com.ebd2.calendario.domain.SemestreViewId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SemestreCalendarioViewJpaRepository
        extends JpaRepository<SemestreCalendarioView, SemestreViewId> {

    List<SemestreCalendarioView> findAllByOrderByAnoAscSemestreAsc();
}
