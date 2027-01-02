-- A apresentação visual (cores, assets, modos de aparência) pertence ao frontend,
-- que resolve o tema pela chave técnica (tema_ui_kit.manifesto_slug) no registry local.
-- O backend mantém apenas a identificação do manifesto. Os caminhos /ui-kits/... gravados
-- na V26 nunca existiram no frontend e deixam de ser publicados.
UPDATE tema_ui_kit
   SET manifesto_json = $${"id": "promessa_estrelas", "nome": "Promessa das Estrelas", "versao": 1}$$
 WHERE produto_id = 'd6ea0632-987c-4c2b-bdd4-2a875074531e'
   AND manifesto_slug = 'promessa_estrelas';
