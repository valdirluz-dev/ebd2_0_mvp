CREATE TABLE criterio (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(40) NOT NULL,
    nome VARCHAR(80) NOT NULL,
    grupo VARCHAR(20) NOT NULL,
    dracmas INTEGER NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_criterio_codigo UNIQUE (codigo),
    -- Grupos do desempenho (RF-018); VISITANTES vem da origem VISITANTE do razão, não daqui
    CONSTRAINT ck_criterio_grupo CHECK (grupo IN ('PRESENCA', 'PONTUALIDADE', 'BIBLIA', 'PERGUNTAS',
        'INTERACAO', 'AULA_MINISTRADA')),
    CONSTRAINT ck_criterio_dracmas CHECK (dracmas > 0)
);

CREATE TRIGGER trg_criterio_updated_at BEFORE UPDATE ON criterio
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();
