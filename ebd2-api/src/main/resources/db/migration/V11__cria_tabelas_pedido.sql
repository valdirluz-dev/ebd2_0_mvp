CREATE TABLE pedido (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    status VARCHAR(10) NOT NULL DEFAULT 'FEITO',
    cancelado_por VARCHAR(10),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),     -- data do status FEITO (ou CONCLUIDO)
    comprado_em TIMESTAMPTZ,
    entregue_em TIMESTAMPTZ,
    cancelado_em TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    total_do_pedido INTEGER NOT NULL DEFAULT 0,         -- mantido pelo gatilho de item_pedido
    usuario_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    -- Físico: FEITO > COMPRADO > ENTREGUE, ou FEITO > CANCELADO. Digital: CONCLUIDO na hora (RF-016, RF-017)
    CONSTRAINT ck_pedido_status CHECK (status IN ('FEITO', 'COMPRADO', 'ENTREGUE', 'CANCELADO', 'CONCLUIDO')),
    CONSTRAINT ck_pedido_total CHECK (total_do_pedido >= 0),
    CONSTRAINT ck_pedido_cancelado_por CHECK (cancelado_por IS NULL OR cancelado_por IN ('ALUNO', 'PROFESSOR')),
    CONSTRAINT ck_pedido_cancelamento CHECK (
        (status = 'CANCELADO') = (cancelado_em IS NOT NULL) AND
        (status = 'CANCELADO') = (cancelado_por IS NOT NULL)),
    CONSTRAINT ck_pedido_comprado CHECK ((status IN ('COMPRADO', 'ENTREGUE')) = (comprado_em IS NOT NULL)),
    CONSTRAINT ck_pedido_entregue CHECK ((status = 'ENTREGUE') = (entregue_em IS NOT NULL))
);

CREATE INDEX idx_pedido_usuario ON pedido (usuario_id, created_at DESC);
CREATE INDEX idx_pedido_status ON pedido (status);

CREATE TRIGGER trg_pedido_updated_at BEFORE UPDATE ON pedido
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_updated_at();

-- Transições permitidas e datas preenchidas automaticamente (RF-016, RF-017)
CREATE OR REPLACE FUNCTION fn_valida_pedido() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.status NOT IN ('FEITO', 'CONCLUIDO') THEN
            RAISE EXCEPTION 'Pedido nasce FEITO (físico) ou CONCLUIDO (digital)';
        END IF;
        IF NEW.total_do_pedido <> 0 THEN
            RAISE EXCEPTION 'O total do pedido é calculado pelos itens';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM usuario WHERE id = NEW.usuario_id AND perfil = 'ALUNO' AND ativo) THEN
            RAISE EXCEPTION 'Só aluno ativo faz pedido';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.usuario_id <> OLD.usuario_id OR NEW.created_at <> OLD.created_at THEN
        RAISE EXCEPTION 'Dono e data do pedido são imutáveis';
    END IF;
    IF NEW.total_do_pedido <> OLD.total_do_pedido
       AND coalesce(current_setting('ebd.recalculo_total', true), '') <> 'on' THEN
        RAISE EXCEPTION 'total_do_pedido só muda pelos itens';
    END IF;
    IF NEW.status <> OLD.status THEN
        IF NOT ((OLD.status = 'FEITO' AND NEW.status IN ('COMPRADO', 'CANCELADO')) OR
                (OLD.status = 'COMPRADO' AND NEW.status = 'ENTREGUE')) THEN
            RAISE EXCEPTION 'Transição de pedido inválida: % para %', OLD.status, NEW.status;
        END IF;
        IF NEW.status = 'COMPRADO' THEN NEW.comprado_em := coalesce(NEW.comprado_em, now()); END IF;
        IF NEW.status = 'ENTREGUE' THEN NEW.entregue_em := coalesce(NEW.entregue_em, now()); END IF;
        IF NEW.status = 'CANCELADO' THEN NEW.cancelado_em := coalesce(NEW.cancelado_em, now()); END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_pedido_valida BEFORE INSERT OR UPDATE ON pedido
    FOR EACH ROW EXECUTE FUNCTION fn_valida_pedido();

CREATE TABLE item_pedido (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    quantidade INTEGER NOT NULL DEFAULT 1,
    preco_unitario INTEGER NOT NULL,   -- preço do produto no momento da compra
    pedido_id UUID NOT NULL REFERENCES pedido (id) ON DELETE RESTRICT,
    produto_id UUID NOT NULL REFERENCES produto (id) ON DELETE RESTRICT,
    CONSTRAINT ck_item_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_item_preco CHECK (preco_unitario >= 0),
    CONSTRAINT uq_item_pedido_produto UNIQUE (pedido_id, produto_id)
);

CREATE INDEX idx_item_pedido_produto ON item_pedido (produto_id);

-- Regras do item: produto ativo e com preço, preço copiado, um só tipo por pedido,
-- digital com quantidade 1 e sem recompra, itens congelados depois do débito
CREATE OR REPLACE FUNCTION fn_valida_item_pedido() RETURNS trigger AS $$
DECLARE
    v_produto produto%ROWTYPE;
    v_pedido pedido%ROWTYPE;
BEGIN
    SELECT * INTO v_produto FROM produto WHERE id = NEW.produto_id;
    SELECT * INTO v_pedido FROM pedido WHERE id = NEW.pedido_id FOR UPDATE;

    IF NOT v_produto.ativo OR v_produto.preco IS NULL THEN
        RAISE EXCEPTION 'Produto inativo ou "em breve" não pode ser pedido (RF-015)';
    END IF;
    IF NEW.preco_unitario <> v_produto.preco THEN
        RAISE EXCEPTION 'preco_unitario deve ser o preço atual do produto (%)', v_produto.preco;
    END IF;
    IF EXISTS (SELECT 1 FROM lancamento_dracma WHERE pedido_id = NEW.pedido_id AND origem = 'COMPRA') THEN
        RAISE EXCEPTION 'Pedido já debitado: itens não podem ser acrescentados';
    END IF;
    IF EXISTS (SELECT 1 FROM item_pedido i JOIN produto p ON p.id = i.produto_id
                WHERE i.pedido_id = NEW.pedido_id AND p.tipo <> v_produto.tipo) THEN
        RAISE EXCEPTION 'Um pedido tem só produtos físicos ou só digitais';
    END IF;
    IF v_produto.tipo = 'FISICO' AND v_pedido.status <> 'FEITO' THEN
        RAISE EXCEPTION 'Pedido de produto físico nasce FEITO';
    END IF;
    IF v_produto.tipo = 'DIGITAL' THEN
        IF v_pedido.status <> 'CONCLUIDO' THEN
            RAISE EXCEPTION 'Pedido de produto digital nasce CONCLUIDO (aplicado na hora, RF-016)';
        END IF;
        IF NEW.quantidade <> 1 THEN
            RAISE EXCEPTION 'Produto digital tem quantidade 1';
        END IF;
        IF EXISTS (SELECT 1 FROM item_pedido i JOIN pedido p ON p.id = i.pedido_id
                    WHERE i.produto_id = NEW.produto_id AND p.usuario_id = v_pedido.usuario_id
                      AND p.id <> NEW.pedido_id) THEN
            RAISE EXCEPTION 'O aluno já possui este produto digital (RF-016)';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_item_pedido_valida BEFORE INSERT ON item_pedido
    FOR EACH ROW EXECUTE FUNCTION fn_valida_item_pedido();

-- Itens são imutáveis depois de gravados (o pedido é um registro de compra)
CREATE TRIGGER trg_item_pedido_imutavel BEFORE UPDATE OR DELETE ON item_pedido
    FOR EACH ROW EXECUTE FUNCTION fn_bloqueia_alteracao();

-- total_do_pedido = soma de quantidade × preço unitário
CREATE OR REPLACE FUNCTION fn_soma_item_no_total() RETURNS trigger AS $$
BEGIN
    PERFORM set_config('ebd.recalculo_total', 'on', true);
    UPDATE pedido SET total_do_pedido = total_do_pedido + NEW.quantidade * NEW.preco_unitario
     WHERE id = NEW.pedido_id;
    PERFORM set_config('ebd.recalculo_total', 'off', true);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_item_pedido_total AFTER INSERT ON item_pedido
    FOR EACH ROW EXECUTE FUNCTION fn_soma_item_no_total();

-- No COMMIT: todo pedido tem ao menos 1 item e, se não é gratuito, o débito (COMPRA) na mesma transação (RNF-013)
CREATE OR REPLACE FUNCTION fn_verifica_pedido_completo() RETURNS trigger AS $$
DECLARE
    v_pedido pedido%ROWTYPE;
BEGIN
    SELECT * INTO v_pedido FROM pedido WHERE id = NEW.id;
    IF NOT EXISTS (SELECT 1 FROM item_pedido WHERE pedido_id = NEW.id) THEN
        RAISE EXCEPTION 'Pedido % sem itens', NEW.id USING ERRCODE = '23514';
    END IF;
    IF v_pedido.total_do_pedido > 0 AND NOT EXISTS
        (SELECT 1 FROM lancamento_dracma WHERE pedido_id = NEW.id AND origem = 'COMPRA') THEN
        RAISE EXCEPTION 'Pedido % sem o débito de compra na mesma transação (RNF-013)', NEW.id
            USING ERRCODE = '23514';
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_pedido_completo
    AFTER INSERT ON pedido
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_verifica_pedido_completo();

-- Background aplicado: produto digital que o aluno obteve (RF-003)
CREATE OR REPLACE FUNCTION fn_valida_background() RETURNS trigger AS $$
BEGIN
    IF NEW.background_produto_id IS NULL THEN
        RETURN NEW;
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.background_produto_id IS NOT DISTINCT FROM OLD.background_produto_id THEN
        RETURN NEW;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM produto WHERE id = NEW.background_produto_id AND tipo = 'DIGITAL') THEN
        RAISE EXCEPTION 'Background precisa ser um produto digital (RF-003)';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pedido p JOIN item_pedido i ON i.pedido_id = p.id
                    WHERE p.usuario_id = NEW.id AND i.produto_id = NEW.background_produto_id
                      AND p.status = 'CONCLUIDO') THEN
        RAISE EXCEPTION 'O aluno só aplica backgrounds que obteve na loja (RF-003)';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_usuario_valida_background BEFORE INSERT OR UPDATE OF background_produto_id ON usuario
    FOR EACH ROW EXECUTE FUNCTION fn_valida_background();
