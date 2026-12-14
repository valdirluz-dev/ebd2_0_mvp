CREATE TABLE parametro (
    chave VARCHAR(50) PRIMARY KEY,
    valor INTEGER NOT NULL,
    descricao VARCHAR(255) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_parametro_chave CHECK (chave ~ '^[A-Z0-9_]{3,50}$'),
    CONSTRAINT ck_parametro_valor CHECK (valor >= 0)
);

CREATE TRIGGER trg_parametro_updated_at BEFORE UPDATE ON parametro
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

-- Leitura de um parâmetro obrigatório pelas funções de gatilho
CREATE OR REPLACE FUNCTION fn_parametro(p_chave VARCHAR) RETURNS INTEGER AS $$
DECLARE
    v_valor INTEGER;
BEGIN
    SELECT valor INTO v_valor FROM parametro WHERE chave = p_chave;
    IF v_valor IS NULL THEN
        RAISE EXCEPTION 'Parâmetro % não cadastrado', p_chave;
    END IF;
    RETURN v_valor;
END;
$$ LANGUAGE plpgsql STABLE;
