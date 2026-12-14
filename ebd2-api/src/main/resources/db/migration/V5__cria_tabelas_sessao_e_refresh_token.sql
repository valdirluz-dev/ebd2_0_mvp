CREATE TABLE sessao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultimo_uso_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    expira_em TIMESTAMPTZ NOT NULL,
    revogada_em TIMESTAMPTZ,
    motivo_revogacao VARCHAR(20),
    CONSTRAINT ck_sessao_motivo CHECK (motivo_revogacao IS NULL OR motivo_revogacao IN
        ('LOGOUT', 'LOGOUT_TODAS', 'TROCA_SENHA', 'SENHA_TEMPORARIA', 'REVOGADA_PROFESSOR',
         'REUSO_TOKEN', 'LIMITE_SESSOES', 'DESATIVACAO')),
    CONSTRAINT ck_sessao_revogacao CHECK ((revogada_em IS NULL) = (motivo_revogacao IS NULL))
);

CREATE INDEX idx_sessao_usuario_ativa ON sessao (usuario_id) WHERE revogada_em IS NULL;
CREATE INDEX idx_sessao_revogada_em ON sessao (revogada_em) WHERE revogada_em IS NOT NULL;

CREATE TABLE refresh_token (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sessao_id UUID NOT NULL REFERENCES sessao (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,  -- SHA-256 em hexadecimal; o token nunca é guardado
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expira_em TIMESTAMPTZ NOT NULL,
    usado_em TIMESTAMPTZ,
    CONSTRAINT uq_refresh_token_hash UNIQUE (token_hash),
    CONSTRAINT ck_refresh_token_hash CHECK (token_hash ~ '^[0-9a-f]{64}$')
);

CREATE INDEX idx_refresh_token_sessao ON refresh_token (sessao_id);
