CREATE TABLE notificacao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo VARCHAR(15) NOT NULL,
    titulo VARCHAR(100) NOT NULL,
    mensagem VARCHAR(500),
    referencia_tipo VARCHAR(30),
    referencia_id UUID,
    lida_em TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    destinatario_id UUID NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    CONSTRAINT ck_notificacao_tipo CHECK (tipo IN ('DRACMAS', 'JUSTIFICATIVA', 'PEDIDO', 'VISITANTE', 'MENSAGEM')),
    CONSTRAINT ck_notificacao_referencia CHECK ((referencia_tipo IS NULL) = (referencia_id IS NULL))
);

CREATE INDEX idx_notificacao_caixa ON notificacao (destinatario_id, created_at DESC);
CREATE INDEX idx_notificacao_nao_lidas ON notificacao (destinatario_id) WHERE lida_em IS NULL;

CREATE TABLE mensagem_sugestao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chave_combinacao VARCHAR(200) NOT NULL,
    texto TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- "ACIMA_MEDIA" ou "ABAIXO_MEDIA:<grupo>" (RF-018)
    CONSTRAINT ck_sugestao_chave CHECK (chave_combinacao ~
        '^(ACIMA_MEDIA|ABAIXO_MEDIA:(PRESENCA|PONTUALIDADE|BIBLIA|PERGUNTAS|INTERACAO|AULA_MINISTRADA|VISITANTES))$'),
    CONSTRAINT ck_sugestao_texto CHECK (char_length(texto) BETWEEN 1 AND 500)
);

CREATE INDEX idx_sugestao_chave ON mensagem_sugestao (chave_combinacao);

CREATE TABLE versiculo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    texto TEXT NOT NULL,
    referencia VARCHAR(60) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_versiculo_referencia UNIQUE (referencia),
    CONSTRAINT ck_versiculo_texto CHECK (char_length(texto) BETWEEN 1 AND 1000)
);

CREATE TABLE material (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo VARCHAR(150) NOT NULL,
    categoria VARCHAR(15) NOT NULL,
    imagem_preview_caminho VARCHAR(255),   -- URL da imagem de preview
    link VARCHAR(500) NOT NULL,
    ordem INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_material_categoria CHECK (categoria IN ('REVISTA', 'VIDEO', 'EBOOK')),
    CONSTRAINT ck_material_link CHECK (link ~ '^https?://'),
    CONSTRAINT ck_material_preview CHECK (imagem_preview_caminho IS NULL OR imagem_preview_caminho ~ '^https?://')
);

CREATE INDEX idx_material_categoria ON material (categoria, ordem);

CREATE TRIGGER trg_material_updated_at BEFORE UPDATE ON material
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();
