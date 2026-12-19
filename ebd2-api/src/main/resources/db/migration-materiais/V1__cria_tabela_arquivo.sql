CREATE TABLE arquivo (
  id            UUID PRIMARY KEY,                -- gerado pela aplicação
  tipo          VARCHAR(10)  NOT NULL CHECK (tipo IN ('PDF','PAGINA')),
  content_type  VARCHAR(50)  NOT NULL,
  tamanho_bytes INTEGER      NOT NULL CHECK (tamanho_bytes > 0 AND tamanho_bytes <= 10485760),
  sha256        CHAR(64)     NOT NULL,
  conteudo      BYTEA        NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT ck_arquivo_tipo_ct CHECK (
    (tipo = 'PDF'    AND content_type = 'application/pdf') OR
    (tipo = 'PAGINA' AND content_type = 'text/html')
  )
);