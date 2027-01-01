CREATE TABLE tema_ui_kit (
    produto_id UUID PRIMARY KEY REFERENCES produto (id) ON DELETE RESTRICT,
    manifesto_slug VARCHAR(80) NOT NULL,
    manifesto_url VARCHAR(500) NOT NULL,
    manifesto_json TEXT NOT NULL,
    versao INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_tema_ui_kit_versao CHECK (versao > 0),
    CONSTRAINT ck_tema_ui_kit_manifesto_slug
        CHECK (manifesto_slug ~ '^[a-z0-9][a-z0-9_-]{0,79}$')
);

CREATE UNIQUE INDEX uq_tema_ui_kit_manifesto_slug ON tema_ui_kit (manifesto_slug);

CREATE TRIGGER trg_tema_ui_kit_updated_at BEFORE UPDATE ON tema_ui_kit
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

CREATE FUNCTION fn_valida_tema_ui_kit_produto() RETURNS trigger AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM produto WHERE id = NEW.produto_id AND tipo = 'DIGITAL'
    ) THEN
        RAISE EXCEPTION 'UI Kit precisa estar associado a um produto digital';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_tema_ui_kit_produto
    BEFORE INSERT OR UPDATE ON tema_ui_kit
    FOR EACH ROW EXECUTE FUNCTION fn_valida_tema_ui_kit_produto();

CREATE TABLE tema_ui_kit_inventario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aluno_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    tema_id UUID NOT NULL REFERENCES tema_ui_kit (produto_id) ON DELETE RESTRICT,
    adquirido_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_tema_ui_kit_inventario_aluno_tema UNIQUE (aluno_id, tema_id)
);

CREATE INDEX idx_tema_ui_kit_inventario_aluno ON tema_ui_kit_inventario (aluno_id, adquirido_em DESC);

CREATE TABLE tema_ui_kit_ativo (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aluno_id UUID NOT NULL UNIQUE,
    tema_id UUID NOT NULL,
    ativado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT fk_tema_ui_kit_ativo_inventario
        FOREIGN KEY (aluno_id, tema_id)
        REFERENCES tema_ui_kit_inventario (aluno_id, tema_id) ON DELETE RESTRICT
);

CREATE FUNCTION fn_registra_tema_ui_kit_adquirido() RETURNS trigger AS $$
BEGIN
    INSERT INTO tema_ui_kit_inventario (aluno_id, tema_id)
    SELECT pedido.usuario_id, NEW.produto_id
      FROM pedido
      JOIN tema_ui_kit tema ON tema.produto_id = NEW.produto_id
     WHERE pedido.id = NEW.pedido_id;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_registra_tema_ui_kit_adquirido
    AFTER INSERT ON item_pedido
    FOR EACH ROW EXECUTE FUNCTION fn_registra_tema_ui_kit_adquirido();
