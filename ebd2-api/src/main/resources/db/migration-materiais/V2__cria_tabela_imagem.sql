CREATE TABLE imagem (
    id UUID PRIMARY KEY,
    content_type VARCHAR(20) NOT NULL
        CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
    tamanho_bytes INTEGER NOT NULL
        CHECK (tamanho_bytes BETWEEN 1 AND 5242880),
    conteudo BYTEA NOT NULL,
    enviado_por UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
