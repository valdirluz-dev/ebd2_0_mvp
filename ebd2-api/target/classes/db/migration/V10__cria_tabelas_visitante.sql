CREATE TABLE visitante (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) NOT NULL,
    convertido BOOLEAN NOT NULL DEFAULT FALSE,
    aluno_id UUID REFERENCES usuario (id) ON DELETE SET NULL,  -- conta criada ao aprovar como aluno
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_visitante_aluno UNIQUE (aluno_id)
);

CREATE TRIGGER trg_visitante_updated_at BEFORE UPDATE ON visitante
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

CREATE TABLE visitante_trimestre (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    convertido_no_credito BOOLEAN NOT NULL,
    decisao VARCHAR(10),
    decidida_em TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    trazido_por_aluno_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    visitante_id UUID NOT NULL REFERENCES visitante (id) ON DELETE RESTRICT,
    trimestre_id UUID NOT NULL REFERENCES periodo (id) ON DELETE RESTRICT,
    CONSTRAINT uq_visitante_trimestre UNIQUE (visitante_id, trimestre_id),
    CONSTRAINT ck_visitante_trimestre_decisao CHECK (decisao IS NULL OR decisao IN ('PENDENTE', 'APROVADO', 'MANTIDO')),
    CONSTRAINT ck_visitante_trimestre_decidida CHECK ((decisao IN ('APROVADO', 'MANTIDO')) = (decidida_em IS NOT NULL))
);

CREATE INDEX idx_visitante_trimestre_aluno ON visitante_trimestre (trazido_por_aluno_id, trimestre_id);
CREATE INDEX idx_visitante_trimestre_pendente ON visitante_trimestre (decisao) WHERE decisao = 'PENDENTE';

CREATE TABLE visita (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    visitante_id UUID NOT NULL REFERENCES visitante (id) ON DELETE RESTRICT,
    trimestre_id UUID NOT NULL REFERENCES periodo (id) ON DELETE RESTRICT,
    aula_id UUID NOT NULL REFERENCES aula (id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_visita_visitante_aula UNIQUE (visitante_id, aula_id),
    -- Toda visita pertence ao vínculo do visitante no trimestre (quem o trouxe)
    CONSTRAINT fk_visita_visitante_trimestre FOREIGN KEY (visitante_id, trimestre_id)
        REFERENCES visitante_trimestre (visitante_id, trimestre_id) ON DELETE RESTRICT
);

CREATE INDEX idx_visita_trimestre ON visita (trimestre_id, visitante_id);
CREATE INDEX idx_visita_aula ON visita (aula_id);

-- Visita em aula não cancelada e dentro do trimestre informado
CREATE OR REPLACE FUNCTION fn_valida_visita() RETURNS trigger AS $$
DECLARE
    v_aula aula%ROWTYPE;
BEGIN
    SELECT * INTO v_aula FROM aula WHERE id = NEW.aula_id;
    IF v_aula.status = 'CANCELADA' THEN
        RAISE EXCEPTION 'Aula cancelada não recebe visita';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM periodo WHERE id = NEW.trimestre_id
                     AND v_aula.data BETWEEN data_inicio AND data_fim) THEN
        RAISE EXCEPTION 'A aula de % não pertence ao trimestre informado', v_aula.data;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_visita_valida BEFORE INSERT OR UPDATE ON visita
    FOR EACH ROW EXECUTE FUNCTION fn_valida_visita();
