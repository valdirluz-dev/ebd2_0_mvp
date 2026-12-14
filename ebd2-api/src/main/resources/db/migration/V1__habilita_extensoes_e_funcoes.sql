-- Permite EXCLUDE com igualdade + sobreposição de intervalos (períodos)
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Mantém updated_at nas tabelas mutáveis
CREATE OR REPLACE FUNCTION fn_atualiza_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Torna uma tabela (ou uma operação) imutável: razão de dracmas, itens de pedido, auditoria
CREATE OR REPLACE FUNCTION fn_bloqueia_alteracao() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Registro imutável: % não permitido em %', TG_OP, TG_TABLE_NAME
        USING ERRCODE = 'P0001';
END;
$$ LANGUAGE plpgsql;

-- "Hoje" no fuso da igreja (RF-004, RF-021): datas de calendário usam America/Recife
CREATE OR REPLACE FUNCTION fn_hoje() RETURNS date AS $$
    SELECT (now() AT TIME ZONE 'America/Recife')::date;
$$ LANGUAGE sql STABLE;
