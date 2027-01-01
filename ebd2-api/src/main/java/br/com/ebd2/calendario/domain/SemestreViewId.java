package br.com.ebd2.calendario.domain;

import java.io.Serializable;
import java.util.Objects;

public class SemestreViewId implements Serializable {

    private int ano;
    private int semestre;

    public SemestreViewId() {
    }

    public SemestreViewId(int ano, int semestre) {
        this.ano = ano;
        this.semestre = semestre;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof SemestreViewId that)) {
            return false;
        }
        return ano == that.ano && semestre == that.semestre;
    }

    @Override
    public int hashCode() {
        return Objects.hash(ano, semestre);
    }
}
