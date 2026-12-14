CREATE TABLE aula (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo VARCHAR(10) NOT NULL,
    data DATE NOT NULL,
    data_original DATE NOT NULL,
    -- Domingo da semana da aula: base da regra de compra semanal (RF-014)
    semana_inicio DATE GENERATED ALWAYS AS (data - EXTRACT(DOW FROM data)::INTEGER) STORED,
    status VARCHAR(10) NOT NULL DEFAULT 'ATIVA',
    ultima_do_trimestre BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_aula_tipo CHECK (tipo IN ('EBD', 'DOUTRINA')),
    CONSTRAINT ck_aula_status CHECK (status IN ('ATIVA', 'CANCELADA')),
    -- Só uma EBD pode ser marcada como "última do trimestre" (RF-029)
    CONSTRAINT ck_aula_ultima CHECK (NOT ultima_do_trimestre OR tipo = 'EBD'),
    -- Sem duas aulas do mesmo tipo na mesma data (RF-004)
    CONSTRAINT uq_aula_tipo_data UNIQUE (tipo, data)
);

CREATE INDEX idx_aula_data ON aula (data);
CREATE INDEX idx_aula_semana ON aula (semana_inicio);

CREATE TRIGGER trg_aula_updated_at BEFORE UPDATE ON aula
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

-- data_original não muda; aula que já passou não muda de data (RF-004, Aut. v2.6)
CREATE OR REPLACE FUNCTION fn_valida_alteracao_aula() RETURNS trigger AS $$
BEGIN
    IF NEW.data_original <> OLD.data_original THEN
        RAISE EXCEPTION 'data_original da aula é imutável';
    END IF;
    IF NEW.data <> OLD.data AND OLD.data < fn_hoje() THEN
        RAISE EXCEPTION 'A aula de % já passou e não pode mudar de data (RF-004)', OLD.data;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_aula_valida_alteracao BEFORE UPDATE ON aula
    FOR EACH ROW EXECUTE FUNCTION fn_valida_alteracao_aula();

-- Cria as aulas padrão de um intervalo (EBD aos domingos, doutrina às terças) sem duplicar (RF-004, RF-029)
CREATE OR REPLACE FUNCTION fn_gera_aulas_padrao(p_inicio DATE, p_fim DATE) RETURNS INTEGER AS $$
DECLARE
    v_qtd INTEGER;
BEGIN
    INSERT INTO aula (tipo, data, data_original)
    SELECT CASE EXTRACT(DOW FROM d) WHEN 0 THEN 'EBD' ELSE 'DOUTRINA' END, d::date, d::date
      FROM generate_series(p_inicio, p_fim, INTERVAL '1 day') AS d
     WHERE EXTRACT(DOW FROM d) IN (0, 2)
    ON CONFLICT ON CONSTRAINT uq_aula_tipo_data DO NOTHING;
    GET DIAGNOSTICS v_qtd = ROW_COUNT;
    RETURN v_qtd;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE evento_calendario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo VARCHAR(100) NOT NULL,
    data DATE NOT NULL,
    descricao VARCHAR(500),
    cor CHAR(7),
    categoria VARCHAR(40),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_evento_cor CHECK (cor IS NULL OR cor ~ '^#[0-9A-Fa-f]{6}$')
);

CREATE INDEX idx_evento_data ON evento_calendario (data);

CREATE TRIGGER trg_evento_updated_at BEFORE UPDATE ON evento_calendario
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();
