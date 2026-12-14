CREATE TABLE badge (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(40),
    nome VARCHAR(60) NOT NULL,
    descricao VARCHAR(255),
    imagem_caminho VARCHAR(255),   -- URL da imagem do badge
    automatico BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_badge_codigo UNIQUE (codigo),
    CONSTRAINT ck_badge_codigo CHECK (codigo IS NULL OR codigo ~ '^[A-Z0-9_]{3,40}$'),
    -- Badges com regra automática são do sistema e têm código estável
    CONSTRAINT ck_badge_automatico CHECK (NOT automatico OR codigo IS NOT NULL),
    -- Badge criado pelo professor exige imagem (US-037)
    CONSTRAINT ck_badge_imagem CHECK (codigo IS NOT NULL OR imagem_caminho IS NOT NULL),
    CONSTRAINT ck_badge_imagem_url CHECK (imagem_caminho IS NULL OR imagem_caminho ~ '^https?://')
);

CREATE TABLE aluno_badge (
    aluno_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    badge_id UUID NOT NULL REFERENCES badge (id) ON DELETE CASCADE,
    concedido_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Remoção pelo professor (RF-019): a linha fica, para a regra automática não conceder de novo
    removido_em TIMESTAMPTZ,
    PRIMARY KEY (aluno_id, badge_id)
);

CREATE INDEX idx_aluno_badge_badge ON aluno_badge (badge_id);

CREATE OR REPLACE FUNCTION fn_valida_aluno_badge() RETURNS trigger AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM usuario WHERE id = NEW.aluno_id AND perfil = 'ALUNO') THEN
        RAISE EXCEPTION 'Badge só é concedido a aluno';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_aluno_badge_valida BEFORE INSERT ON aluno_badge
    FOR EACH ROW EXECUTE FUNCTION fn_valida_aluno_badge();
