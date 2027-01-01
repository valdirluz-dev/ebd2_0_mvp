ALTER TABLE badge
    DROP CONSTRAINT ck_badge_imagem_url;

ALTER TABLE badge
    ADD CONSTRAINT ck_badge_imagem_url
    CHECK (imagem_caminho IS NULL OR imagem_caminho ~ '^https://');
