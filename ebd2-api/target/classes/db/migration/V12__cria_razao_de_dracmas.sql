CREATE TABLE lancamento_dracma (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    origem VARCHAR(15) NOT NULL,
    valor INTEGER NOT NULL,
    conta_pontos BOOLEAN NOT NULL DEFAULT FALSE,
    motivo VARCHAR(255),
    ano_aniversario SMALLINT,
    visitante_trimestre_id UUID REFERENCES visitante_trimestre (id) ON DELETE RESTRICT,
    pedido_id UUID REFERENCES pedido (id) ON DELETE RESTRICT,
    criterio_id UUID REFERENCES criterio (id) ON DELETE RESTRICT,
    aluno_id UUID NOT NULL REFERENCES usuario (id) ON DELETE RESTRICT,
    trimestre_id UUID NOT NULL REFERENCES periodo (id) ON DELETE RESTRICT,
    aula_id UUID REFERENCES aula (id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_lancamento_origem CHECK (origem IN ('CRITERIO', 'VISITANTE', 'EXTRA', 'DESAFIO',
        'ANIVERSARIO', 'SALDO_INICIAL', 'COMPRA', 'ESTORNO', 'AJUSTE')),
    CONSTRAINT ck_lancamento_valor CHECK (valor <> 0),
    CONSTRAINT ck_lancamento_ano CHECK ((origem = 'ANIVERSARIO') = (ano_aniversario IS NOT NULL)),
    -- Campos obrigatórios, sinal do valor e pontos, por origem. Só critérios e visitantes geram pontos;
    -- o AJUSTE só conta pontos quando corrige um critério ou um visitante (RF-005, RF-010, RF-026)
    CONSTRAINT ck_lancamento_coerencia CHECK (
        (origem = 'CRITERIO' AND criterio_id IS NOT NULL AND aula_id IS NOT NULL AND valor > 0
            AND conta_pontos AND visitante_trimestre_id IS NULL AND pedido_id IS NULL) OR
        (origem = 'VISITANTE' AND visitante_trimestre_id IS NOT NULL AND valor > 0 AND conta_pontos
            AND criterio_id IS NULL AND pedido_id IS NULL) OR
        (origem IN ('EXTRA', 'DESAFIO') AND motivo IS NOT NULL AND valor > 0 AND NOT conta_pontos
            AND criterio_id IS NULL AND pedido_id IS NULL AND visitante_trimestre_id IS NULL) OR
        (origem IN ('ANIVERSARIO', 'SALDO_INICIAL') AND valor > 0 AND NOT conta_pontos
            AND criterio_id IS NULL AND pedido_id IS NULL AND visitante_trimestre_id IS NULL AND aula_id IS NULL) OR
        (origem = 'COMPRA' AND pedido_id IS NOT NULL AND valor < 0 AND NOT conta_pontos) OR
        (origem = 'ESTORNO' AND pedido_id IS NOT NULL AND valor > 0 AND NOT conta_pontos) OR
        (origem = 'AJUSTE' AND motivo IS NOT NULL AND pedido_id IS NULL AND
            (NOT conta_pontos OR (criterio_id IS NOT NULL AND aula_id IS NOT NULL)
                              OR visitante_trimestre_id IS NOT NULL)))
);

-- O mesmo critério não é lançado duas vezes ao aluno na mesma aula (RF-006)
CREATE UNIQUE INDEX uq_lancamento_criterio_aula ON lancamento_dracma (aluno_id, aula_id, criterio_id)
    WHERE origem = 'CRITERIO';
-- Dracmas do visitante: uma vez por visitante e trimestre (RF-007)
CREATE UNIQUE INDEX uq_lancamento_visitante ON lancamento_dracma (visitante_trimestre_id)
    WHERE origem = 'VISITANTE';
-- Um débito e no máximo um estorno por pedido (RF-016)
CREATE UNIQUE INDEX uq_lancamento_compra_pedido ON lancamento_dracma (pedido_id) WHERE origem = 'COMPRA';
CREATE UNIQUE INDEX uq_lancamento_estorno_pedido ON lancamento_dracma (pedido_id) WHERE origem = 'ESTORNO';
-- Um presente de aniversário por aluno e ano (RF-021)
CREATE UNIQUE INDEX uq_lancamento_aniversario ON lancamento_dracma (aluno_id, ano_aniversario)
    WHERE origem = 'ANIVERSARIO';

CREATE INDEX idx_lancamento_aluno_data ON lancamento_dracma (aluno_id, created_at DESC);
CREATE INDEX idx_lancamento_trimestre ON lancamento_dracma (trimestre_id, aluno_id, origem);
CREATE INDEX idx_lancamento_aula ON lancamento_dracma (aula_id) WHERE aula_id IS NOT NULL;
CREATE INDEX idx_lancamento_pedido ON lancamento_dracma (pedido_id) WHERE pedido_id IS NOT NULL;

-- Validações que dependem de outras tabelas
CREATE OR REPLACE FUNCTION fn_valida_lancamento() RETURNS trigger AS $$
DECLARE
    v_tri periodo%ROWTYPE;
    v_aula aula%ROWTYPE;
    v_crit criterio%ROWTYPE;
    v_ped pedido%ROWTYPE;
    v_vt visitante_trimestre%ROWTYPE;
    v_data DATE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM usuario WHERE id = NEW.aluno_id AND perfil = 'ALUNO') THEN
        RAISE EXCEPTION 'Só aluno recebe lançamentos de dracmas';
    END IF;

    SELECT * INTO v_tri FROM periodo WHERE id = NEW.trimestre_id;
    IF v_tri.encerrado_em IS NOT NULL THEN
        RAISE EXCEPTION 'Trimestre % encerrado: reabra-o para lançar (RF-029)', v_tri.rotulo;
    END IF;

    -- Competência: data da aula, se houver; senão, a data do lançamento em Recife (RF-029)
    IF NEW.aula_id IS NOT NULL THEN
        SELECT * INTO v_aula FROM aula WHERE id = NEW.aula_id;
        IF v_aula.status = 'CANCELADA' THEN
            RAISE EXCEPTION 'Aula cancelada não gera lançamento';
        END IF;
        v_data := v_aula.data;
    ELSE
        v_data := (NEW.created_at AT TIME ZONE 'America/Recife')::date;
    END IF;
    IF v_data NOT BETWEEN v_tri.data_inicio AND v_tri.data_fim THEN
        RAISE EXCEPTION 'Data de competência % fora do trimestre %', v_data, v_tri.rotulo;
    END IF;

    IF NEW.origem = 'CRITERIO' THEN
        SELECT * INTO v_crit FROM criterio WHERE id = NEW.criterio_id;
        IF NOT v_crit.ativo THEN
            RAISE EXCEPTION 'Critério % desativado', v_crit.codigo;
        END IF;
        IF NEW.valor <> v_crit.dracmas THEN
            RAISE EXCEPTION 'O valor do critério % é %', v_crit.codigo, v_crit.dracmas;
        END IF;
        -- Critérios (inclusive a presença) só para quem está com P na aula (RF-005, RF-006)
        IF NOT EXISTS (SELECT 1 FROM frequencia WHERE aula_id = NEW.aula_id
                         AND aluno_id = NEW.aluno_id AND situacao = 'P') THEN
            RAISE EXCEPTION 'Critério só para aluno presente (P) na aula (RF-006)';
        END IF;
        -- Uma só pontualidade por aluno e aula
        IF v_crit.grupo = 'PONTUALIDADE' AND EXISTS (
            SELECT 1 FROM lancamento_dracma l JOIN criterio c ON c.id = l.criterio_id
             WHERE l.origem = 'CRITERIO' AND l.aluno_id = NEW.aluno_id AND l.aula_id = NEW.aula_id
               AND c.grupo = 'PONTUALIDADE') THEN
            RAISE EXCEPTION 'Pontualidade já lançada para o aluno nesta aula';
        END IF;
    END IF;

    IF NEW.visitante_trimestre_id IS NOT NULL THEN
        SELECT * INTO v_vt FROM visitante_trimestre WHERE id = NEW.visitante_trimestre_id;
        IF v_vt.trimestre_id <> NEW.trimestre_id OR v_vt.trazido_por_aluno_id <> NEW.aluno_id THEN
            RAISE EXCEPTION 'O crédito do visitante vai ao aluno que o trouxe, no trimestre do vínculo (RF-007)';
        END IF;
    END IF;

    IF NEW.pedido_id IS NOT NULL THEN
        SELECT * INTO v_ped FROM pedido WHERE id = NEW.pedido_id;
        IF v_ped.usuario_id <> NEW.aluno_id THEN
            RAISE EXCEPTION 'Lançamento do pedido deve ser do dono do pedido';
        END IF;
        IF NEW.origem = 'COMPRA' AND NEW.valor <> -v_ped.total_do_pedido THEN
            RAISE EXCEPTION 'O débito deve ser igual ao total do pedido (%)', v_ped.total_do_pedido;
        END IF;
        IF NEW.origem = 'ESTORNO' THEN
            IF v_ped.status <> 'CANCELADO' THEN
                RAISE EXCEPTION 'Estorno só de pedido cancelado (RF-016)';
            END IF;
            IF NEW.valor <> v_ped.total_do_pedido THEN
                RAISE EXCEPTION 'O estorno é integral (%)', v_ped.total_do_pedido;
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_lancamento_valida BEFORE INSERT ON lancamento_dracma
    FOR EACH ROW EXECUTE FUNCTION fn_valida_lancamento();

-- Razão imutável: correções entram como novo lançamento (AJUSTE ou ESTORNO)
CREATE TRIGGER trg_lancamento_imutavel BEFORE UPDATE OR DELETE ON lancamento_dracma
    FOR EACH ROW EXECUTE FUNCTION fn_bloqueia_alteracao();

-- Aplica o lançamento ao saldo na mesma transação; o CHECK ck_usuario_saldo barra saldo negativo,
-- e o UPDATE bloqueia a linha do aluno, serializando compras simultâneas (RNF-013, US-048)
CREATE OR REPLACE FUNCTION fn_aplica_lancamento_no_saldo() RETURNS trigger AS $$
BEGIN
    PERFORM set_config('ebd.lancamento_em_curso', 'on', true);
    UPDATE usuario SET saldo_dracmas = saldo_dracmas + NEW.valor WHERE id = NEW.aluno_id;
    PERFORM set_config('ebd.lancamento_em_curso', 'off', true);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_lancamento_aplica_saldo AFTER INSERT ON lancamento_dracma
    FOR EACH ROW EXECUTE FUNCTION fn_aplica_lancamento_no_saldo();

-- No COMMIT: aulas e visitas com registros continuam dentro do trimestre ao qual estão ligadas.
-- Cobre a mudança de data da aula (RF-004) e a mudança de datas do trimestre (RF-029).
CREATE OR REPLACE FUNCTION fn_verifica_competencia() RETURNS trigger AS $$
DECLARE
    v_aula_id UUID;
BEGIN
    IF TG_TABLE_NAME = 'aula' THEN
        SELECT a.id INTO v_aula_id
          FROM aula a
          JOIN (SELECT aula_id, trimestre_id FROM lancamento_dracma WHERE aula_id = NEW.id
                UNION SELECT aula_id, trimestre_id FROM visita WHERE aula_id = NEW.id) r ON r.aula_id = a.id
          JOIN periodo p ON p.id = r.trimestre_id
         WHERE a.id = NEW.id AND a.data NOT BETWEEN p.data_inicio AND p.data_fim
         LIMIT 1;
    ELSE
        SELECT a.id INTO v_aula_id
          FROM (SELECT aula_id, trimestre_id FROM lancamento_dracma WHERE trimestre_id = NEW.id AND aula_id IS NOT NULL
                UNION SELECT aula_id, trimestre_id FROM visita WHERE trimestre_id = NEW.id) r
          JOIN aula a ON a.id = r.aula_id
          JOIN periodo p ON p.id = r.trimestre_id
         WHERE a.data NOT BETWEEN p.data_inicio AND p.data_fim
         LIMIT 1;
    END IF;
    IF v_aula_id IS NOT NULL THEN
        RAISE EXCEPTION 'A aula % tem registros de outro trimestre: ajuste as datas do trimestre (RF-004, RF-029)',
            v_aula_id USING ERRCODE = '23514';
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_aula_competencia
    AFTER UPDATE OF data ON aula
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_verifica_competencia();

CREATE CONSTRAINT TRIGGER trg_periodo_competencia
    AFTER UPDATE OF data_inicio, data_fim ON periodo
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_verifica_competencia();
