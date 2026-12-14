CREATE TABLE resultado_trimestral (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pontos INTEGER NOT NULL,
    presencas INTEGER NOT NULL,
    percentual_frequencia NUMERIC(5,2),   -- NULL = "n/d" (nenhuma EBD com frequência no trimestre)
    posicao INTEGER NOT NULL,
    elegivel BOOLEAN NOT NULL,
    premiado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),   -- data do arquivamento
    aluno_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    trimestre_id UUID NOT NULL REFERENCES periodo (id) ON DELETE RESTRICT,
    CONSTRAINT uq_resultado_trimestre_aluno UNIQUE (trimestre_id, aluno_id),
    CONSTRAINT ck_resultado_posicao CHECK (posicao > 0),
    CONSTRAINT ck_resultado_presencas CHECK (presencas >= 0),
    CONSTRAINT ck_resultado_percentual CHECK (percentual_frequencia IS NULL OR percentual_frequencia BETWEEN 0 AND 100),
    CONSTRAINT ck_resultado_premiado CHECK (NOT premiado OR elegivel),
    -- Sem EBD registrada, o aluno não é elegível (RF-012)
    CONSTRAINT ck_resultado_nd CHECK (percentual_frequencia IS NOT NULL OR NOT elegivel)
);

CREATE INDEX idx_resultado_trimestre ON resultado_trimestral (trimestre_id, posicao);
