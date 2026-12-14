CREATE TABLE produto (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) NOT NULL,
    descricao VARCHAR(500),
    tipo VARCHAR(7) NOT NULL,
    preco INTEGER,                 -- NULL = "em breve"; 0 = gratuito
    imagem_url VARCHAR(500),       -- no produto digital de background, é a imagem do fundo
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_produto_tipo CHECK (tipo IN ('FISICO', 'DIGITAL')),
    CONSTRAINT ck_produto_preco CHECK (preco IS NULL OR preco >= 0),
    CONSTRAINT ck_produto_imagem_url CHECK (imagem_url IS NULL OR imagem_url ~ '^https?://'),
    -- Produto digital é o background: precisa da imagem (RF-003)
    CONSTRAINT ck_produto_digital_imagem CHECK (tipo = 'FISICO' OR imagem_url IS NOT NULL)
);

CREATE INDEX idx_produto_tipo_ativo ON produto (tipo, ativo);

CREATE TRIGGER trg_produto_updated_at BEFORE UPDATE ON produto
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();
