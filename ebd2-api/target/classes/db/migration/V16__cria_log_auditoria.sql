CREATE TABLE log_auditoria (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ator_id UUID REFERENCES usuario (id) ON DELETE RESTRICT,
    acao VARCHAR(50) NOT NULL,
    entidade VARCHAR(50) NOT NULL,
    entidade_id UUID,
    dados_antes JSONB,    -- nunca inclui senha_hash
    dados_depois JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_auditoria_entidade ON log_auditoria (entidade, entidade_id);
CREATE INDEX idx_auditoria_ator ON log_auditoria (ator_id, created_at DESC);
CREATE INDEX idx_auditoria_created_at ON log_auditoria (created_at DESC);

CREATE TRIGGER trg_auditoria_imutavel BEFORE UPDATE OR DELETE ON log_auditoria
    FOR EACH ROW EXECUTE FUNCTION fn_bloqueia_alteracao();

-- Auditoria genérica (RNF-004). A aplicação informa quem age com
--   SET LOCAL ebd.ator_id = '<uuid do usuário>';
-- no início de cada transação de escrita (vazio = sistema).
-- TG_ARGV: colunas ignoradas na comparação (ex.: contadores de login).
-- A aplicação também grava linhas próprias para ações sem tabela (ex.: LOGIN_BLOQUEADO).
CREATE OR REPLACE FUNCTION fn_audita() RETURNS trigger AS $$
DECLARE
    v_antes JSONB;
    v_depois JSONB;
    v_ignorar TEXT[] := ARRAY['senha_hash', 'updated_at'] || TG_ARGV;
    v_chave TEXT;
    v_id TEXT;
BEGIN
    IF TG_OP <> 'INSERT' THEN v_antes := to_jsonb(OLD) - v_ignorar; END IF;
    IF TG_OP <> 'DELETE' THEN v_depois := to_jsonb(NEW) - v_ignorar; END IF;

    IF TG_OP = 'UPDATE' THEN
        -- Guarda só as colunas que mudaram; sem mudança relevante, não registra
        FOR v_chave IN SELECT jsonb_object_keys(v_depois) LOOP
            IF v_antes -> v_chave = v_depois -> v_chave THEN
                v_antes := v_antes - v_chave;
                v_depois := v_depois - v_chave;
            END IF;
        END LOOP;
        IF v_depois = '{}'::jsonb THEN
            RETURN NULL;
        END IF;
    END IF;

    v_id := coalesce(to_jsonb(NEW), to_jsonb(OLD)) ->> 'id';
    IF v_id IS NULL OR v_id !~ '^[0-9a-f-]{36}$' THEN
        v_id := coalesce(to_jsonb(NEW), to_jsonb(OLD)) ->> 'aluno_id';
    END IF;

    INSERT INTO log_auditoria (ator_id, acao, entidade, entidade_id, dados_antes, dados_depois)
    VALUES (nullif(current_setting('ebd.ator_id', true), '')::uuid,
            TG_OP, TG_TABLE_NAME,
            CASE WHEN v_id ~ '^[0-9a-f-]{36}$' THEN v_id::uuid END,
            v_antes, v_depois);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audita_usuario AFTER INSERT OR UPDATE OR DELETE ON usuario
    FOR EACH ROW EXECUTE FUNCTION fn_audita('tentativas_login_falhas', 'bloqueado_ate', 'saldo_dracmas');
CREATE TRIGGER trg_audita_lancamento AFTER INSERT ON lancamento_dracma
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_frequencia AFTER INSERT OR UPDATE OR DELETE ON frequencia
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_justificativa AFTER INSERT OR UPDATE ON justificativa_falta
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_pedido AFTER INSERT OR UPDATE ON pedido
    FOR EACH ROW EXECUTE FUNCTION fn_audita('total_do_pedido');
CREATE TRIGGER trg_audita_aluno_badge AFTER INSERT OR UPDATE OR DELETE ON aluno_badge
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_aula AFTER INSERT OR UPDATE OR DELETE ON aula
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_periodo AFTER INSERT OR UPDATE OR DELETE ON periodo
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_visitante AFTER INSERT OR UPDATE ON visitante
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_visitante_trimestre AFTER INSERT OR UPDATE ON visitante_trimestre
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_produto AFTER INSERT OR UPDATE OR DELETE ON produto
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_criterio AFTER INSERT OR UPDATE ON criterio
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_parametro AFTER UPDATE ON parametro
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
CREATE TRIGGER trg_audita_resultado AFTER INSERT OR DELETE ON resultado_trimestral
    FOR EACH ROW EXECUTE FUNCTION fn_audita();
