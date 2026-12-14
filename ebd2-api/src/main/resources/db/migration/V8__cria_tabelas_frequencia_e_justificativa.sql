CREATE TABLE frequencia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    situacao VARCHAR(2) NOT NULL,
    registrado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    aluno_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    aula_id UUID NOT NULL REFERENCES aula (id) ON DELETE RESTRICT,
    CONSTRAINT ck_frequencia_situacao CHECK (situacao IN ('P', 'F', 'FJ')),
    CONSTRAINT uq_frequencia_aula_aluno UNIQUE (aula_id, aluno_id)
);

CREATE INDEX idx_frequencia_aluno ON frequencia (aluno_id);

CREATE TRIGGER trg_frequencia_updated_at BEFORE UPDATE ON frequencia
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

-- Frequência só de aluno, em aula não cancelada (RF-005)
CREATE OR REPLACE FUNCTION fn_valida_frequencia() RETURNS trigger AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM usuario WHERE id = NEW.aluno_id AND perfil = 'ALUNO') THEN
        RAISE EXCEPTION 'Frequência só pode ser registrada para aluno';
    END IF;
    IF EXISTS (SELECT 1 FROM aula WHERE id = NEW.aula_id AND status = 'CANCELADA') THEN
        RAISE EXCEPTION 'Aula cancelada não recebe frequência (RF-005)';
    END IF;
    IF TG_OP = 'UPDATE' AND (NEW.aluno_id <> OLD.aluno_id OR NEW.aula_id <> OLD.aula_id) THEN
        RAISE EXCEPTION 'Aluno e aula da frequência são imutáveis';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_frequencia_valida BEFORE INSERT OR UPDATE ON frequencia
    FOR EACH ROW EXECUTE FUNCTION fn_valida_frequencia();

CREATE TABLE justificativa_falta (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    texto TEXT NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'PENDENTE',
    decidida_em TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    frequencia_id UUID NOT NULL REFERENCES frequencia (id) ON DELETE RESTRICT,
    CONSTRAINT ck_justificativa_texto CHECK (char_length(texto) BETWEEN 1 AND 5000),
    CONSTRAINT ck_justificativa_status CHECK (status IN ('PENDENTE', 'ACEITA', 'REJEITADA')),
    CONSTRAINT ck_justificativa_decisao CHECK ((status = 'PENDENTE') = (decidida_em IS NULL))
);

-- Só uma justificativa pendente por falta (RF-013)
CREATE UNIQUE INDEX uq_justificativa_pendente ON justificativa_falta (frequencia_id) WHERE status = 'PENDENTE';
-- No máximo uma aceita por falta
CREATE UNIQUE INDEX uq_justificativa_aceita ON justificativa_falta (frequencia_id) WHERE status = 'ACEITA';
CREATE INDEX idx_justificativa_status ON justificativa_falta (status, created_at);

-- Envio só para falta (F), até o limite de rejeições; decisão só a partir de PENDENTE (RF-013)
CREATE OR REPLACE FUNCTION fn_valida_justificativa() RETURNS trigger AS $$
DECLARE
    v_situacao VARCHAR(2);
    v_rejeicoes INTEGER;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT situacao INTO v_situacao FROM frequencia WHERE id = NEW.frequencia_id;
        IF v_situacao <> 'F' THEN
            RAISE EXCEPTION 'Só uma falta (F) pode ser justificada (RF-013)';
        END IF;
        SELECT count(*) INTO v_rejeicoes FROM justificativa_falta
         WHERE frequencia_id = NEW.frequencia_id AND status = 'REJEITADA';
        IF v_rejeicoes >= fn_parametro('JUSTIFICATIVA_REJEICOES_MAX') THEN
            RAISE EXCEPTION 'Limite de rejeições atingido; revisão só com o professor (RF-013)';
        END IF;
        IF NEW.status <> 'PENDENTE' THEN
            RAISE EXCEPTION 'Justificativa nasce pendente';
        END IF;
    ELSE
        IF NEW.texto <> OLD.texto OR NEW.frequencia_id <> OLD.frequencia_id THEN
            RAISE EXCEPTION 'Texto e falta da justificativa são imutáveis';
        END IF;
        IF NEW.status <> OLD.status THEN
            IF OLD.status <> 'PENDENTE' THEN
                RAISE EXCEPTION 'Justificativa já decidida (RF-013)';
            END IF;
            NEW.decidida_em := coalesce(NEW.decidida_em, now());
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_justificativa_valida BEFORE INSERT OR UPDATE ON justificativa_falta
    FOR EACH ROW EXECUTE FUNCTION fn_valida_justificativa();
