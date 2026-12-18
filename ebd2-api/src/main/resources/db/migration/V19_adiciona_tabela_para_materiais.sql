ALTER TABLE material
  ADD COLUMN tipo_conteudo VARCHAR(10) NOT NULL DEFAULT 'LINK',
  ADD COLUMN arquivo_id    UUID,
  ADD COLUMN tamanho_bytes INTEGER,
  ADD COLUMN sha256        CHAR(64),
  ADD COLUMN nome_arquivo  VARCHAR(200);

ALTER TABLE material ALTER COLUMN link DROP NOT NULL;

ALTER TABLE material ADD CONSTRAINT ck_material_tipo
  CHECK (tipo_conteudo IN ('LINK','PDF','PAGINA'));

ALTER TABLE material ADD CONSTRAINT ck_material_coerencia CHECK (
  (tipo_conteudo = 'LINK' AND link IS NOT NULL AND arquivo_id IS NULL)
  OR
  (tipo_conteudo IN ('PDF','PAGINA') AND arquivo_id IS NOT NULL AND link IS NULL)
);