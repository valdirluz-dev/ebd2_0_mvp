CREATE TABLE usuario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome_usuario VARCHAR(30) NOT NULL,
    nome VARCHAR(100) NOT NULL,
    data_nascimento DATE,
    perfil VARCHAR(10) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    deve_trocar_senha BOOLEAN NOT NULL DEFAULT TRUE,
    tentativas_login_falhas SMALLINT NOT NULL DEFAULT 0,
    bloqueado_ate TIMESTAMPTZ,
    foto_caminho VARCHAR(255),     -- URL da foto reduzida (a foto é o avatar, RF-003)
    bio VARCHAR(500),
    tema VARCHAR(6) NOT NULL DEFAULT 'CLARO',
    saldo_dracmas INTEGER NOT NULL DEFAULT 0,
    background_produto_id UUID REFERENCES produto (id) ON DELETE RESTRICT,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_usuario_perfil CHECK (perfil IN ('ALUNO', 'PROFESSOR')),
    CONSTRAINT ck_usuario_tema CHECK (tema IN ('CLARO', 'ESCURO')),
    CONSTRAINT ck_usuario_tentativas CHECK (tentativas_login_falhas >= 0),
    CONSTRAINT ck_usuario_nome_usuario CHECK (nome_usuario ~ '^[A-Za-z0-9._-]{3,30}$'),
    CONSTRAINT ck_usuario_nascimento CHECK (perfil = 'PROFESSOR' OR data_nascimento IS NOT NULL),
    CONSTRAINT ck_usuario_foto CHECK (foto_caminho IS NULL OR foto_caminho ~ '^https?://'),
    -- Saldo nunca negativo, sem exceção (RF-010, RNF-013); professor não tem saldo
    CONSTRAINT ck_usuario_saldo CHECK (saldo_dracmas >= 0),
    CONSTRAINT ck_usuario_saldo_professor CHECK (perfil = 'ALUNO' OR saldo_dracmas = 0),
    CONSTRAINT ck_usuario_background_professor CHECK (perfil = 'ALUNO' OR background_produto_id IS NULL)
);

-- Nome de usuário único sem distinção de maiúsculas (RF-002)
CREATE UNIQUE INDEX uq_usuario_nome_usuario_ci ON usuario (lower(nome_usuario));
-- Um único professor (03, Público alvo)
CREATE UNIQUE INDEX uq_usuario_professor_unico ON usuario ((perfil)) WHERE perfil = 'PROFESSOR';
CREATE INDEX idx_usuario_perfil_ativo ON usuario (perfil, ativo);

CREATE TRIGGER trg_usuario_updated_at BEFORE UPDATE ON usuario
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

-- saldo_dracmas é um cache do razão: só muda pelo gatilho de lancamento_dracma (V12)
CREATE OR REPLACE FUNCTION fn_protege_saldo() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.saldo_dracmas <> 0 THEN
        RAISE EXCEPTION 'O saldo nasce em zero; use um lançamento SALDO_INICIAL (RF-009)';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.saldo_dracmas IS DISTINCT FROM OLD.saldo_dracmas
       AND coalesce(current_setting('ebd.lancamento_em_curso', true), '') <> 'on' THEN
        RAISE EXCEPTION 'saldo_dracmas só muda por lançamento em lancamento_dracma (RF-010)';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_usuario_protege_saldo BEFORE INSERT OR UPDATE ON usuario
    FOR EACH ROW EXECUTE FUNCTION fn_protege_saldo();
