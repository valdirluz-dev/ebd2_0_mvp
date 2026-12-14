CREATE TABLE periodo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo VARCHAR(10) NOT NULL DEFAULT 'TRIMESTRE',
    rotulo VARCHAR(30) NOT NULL,
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL,
    encerrado_em TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Só trimestres são gravados; o semestre é derivado (vw_semestre, V18)
    CONSTRAINT ck_periodo_tipo CHECK (tipo = 'TRIMESTRE'),
    CONSTRAINT ck_periodo_datas CHECK (data_fim > data_inicio),
    CONSTRAINT uq_periodo_tipo_rotulo UNIQUE (tipo, rotulo),
    -- Sem sobreposição (RF-029); adiável para permitir mover o fim de um e o início do vizinho na mesma transação
    CONSTRAINT ex_periodo_sem_sobreposicao EXCLUDE USING gist
        (tipo WITH =, daterange(data_inicio, data_fim, '[]') WITH &&)
        DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX idx_periodo_datas ON periodo (data_inicio, data_fim);

CREATE TRIGGER trg_periodo_updated_at BEFORE UPDATE ON periodo
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

-- Trimestres contíguos: o início de um é o dia seguinte ao fim do anterior (RF-029, Aut. v2.5).
-- Verificado no COMMIT, para a aplicação ajustar os dois vizinhos na mesma transação.
CREATE OR REPLACE FUNCTION fn_verifica_contiguidade_periodo() RETURNS trigger AS $$
DECLARE
    v_lacuna RECORD;
BEGIN
    SELECT rotulo, data_inicio, fim_anterior INTO v_lacuna
      FROM (SELECT rotulo, data_inicio,
                   lag(data_fim) OVER (ORDER BY data_inicio) AS fim_anterior
              FROM periodo WHERE tipo = 'TRIMESTRE') t
     WHERE fim_anterior IS NOT NULL AND data_inicio <> fim_anterior + 1
     LIMIT 1;
    IF FOUND THEN
        RAISE EXCEPTION 'Trimestres não contíguos: % começa em %, mas o anterior termina em %',
            v_lacuna.rotulo, v_lacuna.data_inicio, v_lacuna.fim_anterior
            USING ERRCODE = '23514';
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_periodo_contiguo
    AFTER INSERT OR UPDATE OR DELETE ON periodo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_verifica_contiguidade_periodo();
