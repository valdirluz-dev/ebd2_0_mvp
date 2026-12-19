ALTER TABLE material
    ADD COLUMN IF NOT EXISTS descricao TEXT,
    ADD COLUMN IF NOT EXISTS url TEXT,
    ADD COLUMN IF NOT EXISTS preview_url TEXT,
    ADD COLUMN IF NOT EXISTS ativo BOOLEAN;

UPDATE material
SET ativo = TRUE
WHERE ativo IS NULL;

ALTER TABLE material
    ALTER COLUMN ativo SET DEFAULT TRUE,
    ALTER COLUMN ativo SET NOT NULL,
    ALTER COLUMN link DROP NOT NULL;

UPDATE material
SET url = link
WHERE tipo_conteudo = 'LINK'
  AND url IS NULL;

ALTER TABLE material
    DROP CONSTRAINT ck_material_coerencia,
    DROP CONSTRAINT ck_material_link;

ALTER TABLE material
    ADD CONSTRAINT ck_material_conteudo_arquivo CHECK (
        tipo_conteudo IS NOT NULL
        AND (
            (tipo_conteudo = 'LINK' AND url IS NOT NULL AND arquivo_id IS NULL)
            OR (
                tipo_conteudo IN ('PDF', 'PAGINA')
                AND url IS NULL
                AND arquivo_id IS NOT NULL
                AND nome_arquivo IS NOT NULL
            )
        )
    );
