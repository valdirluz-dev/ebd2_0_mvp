ALTER TABLE produto
    DROP CONSTRAINT ck_produto_imagem_url;

ALTER TABLE produto
    ADD CONSTRAINT ck_produto_imagem_url
        CHECK (imagem_url IS NULL
            OR imagem_url ~ '^https?://'
            OR imagem_url ~ '^/themes/[a-z0-9][a-z0-9_-]{0,79}/preview[.]jpg$');

INSERT INTO produto (id, nome, descricao, tipo, preco, imagem_url, ativo)
VALUES (
    'd6ea0632-987c-4c2b-bdd4-2a875074531e',
    'Promessa das Estrelas',
    'Uma experiência visual imersiva inspirada no universo, nas galáxias e nas estrelas.',
    'DIGITAL',
    10,
    '/themes/promessa_estrelas/preview.jpg',
    TRUE
);

INSERT INTO tema_ui_kit (
    produto_id, manifesto_slug, manifesto_url, manifesto_json, versao
)
VALUES (
    'd6ea0632-987c-4c2b-bdd4-2a875074531e',
    'promessa_estrelas',
    '/api/v1/temas/d6ea0632-987c-4c2b-bdd4-2a875074531e/manifest',
    $${
      "id": "promessa_estrelas",
      "nome": "Promessa das Estrelas",
      "versao": 1,
      "cores": {
        "light": {
          "primary": "#7048A8",
          "background": "#F7F3FC",
          "surface": "#FFFFFF",
          "text": "#241A32"
        },
        "dark": {
          "primary": "#C09BFF",
          "background": "#110B1C",
          "surface": "#20162F",
          "text": "#F7F0FF"
        }
      },
      "assets": {
        "wallpaper": "/ui-kits/promessa_estrelas/wallpaper.webp",
        "rankingBackground": "/ui-kits/promessa_estrelas/ranking-background.webp",
        "avatarFrame": "/ui-kits/promessa_estrelas/avatar-frame.webp",
        "rankingFrame": "/ui-kits/promessa_estrelas/ranking-frame.webp",
        "loginBackground": "/ui-kits/promessa_estrelas/login-background.webp"
      },
      "tipografia": {},
      "componentes": {}
    }$$,
    1
);
