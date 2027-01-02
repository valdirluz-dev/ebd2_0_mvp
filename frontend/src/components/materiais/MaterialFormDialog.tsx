import React, { useEffect, useState } from 'react';
import { FileText, Globe, FileCode2, Upload, AlertCircle } from 'lucide-react';
import { ErroApiException } from '../../api/cliente';
import { apiAtualizarMaterial, apiCriarMaterial } from '../../api/endpoints';
import type {
  CategoriaMaterial,
  MaterialResponse,
  TipoConteudoMaterial,
} from '../../api/tipos';
import { formatarMensagemErro } from '../../mensagens';
import {
  formatarTamanhoBytes,
  montarFormDataMaterial,
  normalizarDadosMaterialParaEnvio,
  validarArquivoMaterial,
  validarUrlHttpEstrita,
} from '../../utils/materiaisHelpers';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Select, TextArea, TextField } from '../ui/FormFields';

interface MaterialFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  material: MaterialResponse | null;
  proximaOrdem: number;
  aoSalvar: (salvo: MaterialResponse, eraEdicao: boolean) => void;
}

export function MaterialFormDialog({
  open,
  onOpenChange,
  material,
  proximaOrdem,
  aoSalvar,
}: MaterialFormDialogProps) {
  const ehEdicao = Boolean(material);

  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<CategoriaMaterial>('REVISTA');
  const [tipoConteudo, setTipoConteudo] = useState<TipoConteudoMaterial>('LINK');
  const [url, setUrl] = useState('');
  const [nomeArquivo, setNomeArquivo] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [ordem, setOrdem] = useState('0');
  const [ativo, setAtivo] = useState(true);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [validandoArquivo, setValidandoArquivo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (material) {
      setTitulo(material.titulo);
      setDescricao(material.descricao ?? '');
      setCategoria(material.categoria);
      setTipoConteudo(material.tipoConteudo);
      setUrl(material.tipoConteudo === 'LINK' ? (material.url ?? '') : '');
      setNomeArquivo(material.tipoConteudo === 'LINK' ? '' : (material.nomeArquivo ?? ''));
      setArquivo(null);
      setPreviewUrl(material.previewUrl ?? '');
      setOrdem(String(material.ordem ?? 0));
      setAtivo(Boolean(material.ativo));
    } else {
      setTitulo('');
      setDescricao('');
      setCategoria('REVISTA');
      setTipoConteudo('LINK');
      setUrl('');
      setNomeArquivo('');
      setArquivo(null);
      setPreviewUrl('');
      setOrdem(String(proximaOrdem));
      setAtivo(true);
    }
    setErroForm(null);
    setValidandoArquivo(false);
    setEnviando(false);
  }, [open, material, proximaOrdem]);

  const mudouEntreTiposArquivo =
    Boolean(material) &&
    material!.tipoConteudo !== tipoConteudo &&
    tipoConteudo !== 'LINK';

  const arquivoObrigatorio =
    tipoConteudo !== 'LINK' && (!ehEdicao || mudouEntreTiposArquivo);

  function handleChangeTipo(novoTipo: TipoConteudoMaterial) {
    setTipoConteudo(novoTipo);
    setErroForm(null);
    setArquivo(null);
    if (novoTipo === 'LINK') {
      setNomeArquivo('');
    } else if (material && material.tipoConteudo === novoTipo) {
      setNomeArquivo(material.nomeArquivo ?? '');
    } else {
      setNomeArquivo('');
    }
  }

  async function handleSelectFile(e: React.ChangeEvent<HTMLInputElement>) {
    setErroForm(null);
    const selecionado = e.target.files?.[0] ?? null;
    if (!selecionado) {
      setArquivo(null);
      return;
    }

    setValidandoArquivo(true);
    try {
      const erroValidacao = await validarArquivoMaterial(tipoConteudo, selecionado);
      if (erroValidacao) {
        setErroForm(erroValidacao);
        setArquivo(null);
        e.target.value = '';
        return;
      }
      setArquivo(selecionado);
      setNomeArquivo(selecionado.name);
    } finally {
      setValidandoArquivo(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (enviando || validandoArquivo) return;
    setErroForm(null);

    if (!titulo.trim()) {
      setErroForm('Informe o título do material.');
      return;
    }

    if (previewUrl.trim() && !validarUrlHttpEstrita(previewUrl.trim())) {
      setErroForm('A URL de preview deve ser um endereço válido começando com http:// ou https://.');
      return;
    }

    const ordemNum = Number.parseInt(ordem, 10);
    if (!Number.isFinite(ordemNum) || ordemNum < 0) {
      setErroForm('Informe uma ordem numérica igual ou maior que 0.');
      return;
    }

    if (tipoConteudo === 'LINK') {
      if (!url.trim() || !validarUrlHttpEstrita(url.trim())) {
        setErroForm('Informe uma URL de conteúdo válida começando com http:// ou https://.');
        return;
      }
    } else {
      if (arquivoObrigatorio && !arquivo) {
        setErroForm(
          mudouEntreTiposArquivo
            ? 'Ao alterar o tipo entre PDF e Página HTML, envie um novo arquivo correspondente.'
            : `Selecione um arquivo ${tipoConteudo === 'PDF' ? 'PDF (.pdf, até 10 MB)' : 'HTML (.html UTF-8, até 2 MB)'}.`
        );
        return;
      }
      if (!nomeArquivo.trim()) {
        setErroForm('Informe o nome do arquivo.');
        return;
      }
      if (arquivo) {
        const erroArq = await validarArquivoMaterial(tipoConteudo, arquivo);
        if (erroArq) {
          setErroForm(erroArq);
          return;
        }
      }
    }

    const dados = normalizarDadosMaterialParaEnvio({
      titulo,
      descricao,
      categoria,
      tipoConteudo,
      url: tipoConteudo === 'LINK' ? url : null,
      nomeArquivo: tipoConteudo === 'LINK' ? null : nomeArquivo,
      previewUrl,
      ordem: ordemNum,
      ativo,
    });

    const formData = montarFormDataMaterial(dados, tipoConteudo === 'LINK' ? null : arquivo);

    setEnviando(true);
    try {
      const salvo = ehEdicao && material
        ? await apiAtualizarMaterial(material.id, formData)
        : await apiCriarMaterial(formData);
      aoSalvar(salvo, ehEdicao);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ErroApiException) {
        setErroForm(formatarMensagemErro(err.codigo, err.detalhes, err.message));
      } else {
        setErroForm(formatarMensagemErro('ERRO_INTERNO'));
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!enviando) onOpenChange(o);
      }}
      title={ehEdicao ? 'Editar material' : 'Novo material'}
      description={
        ehEdicao
          ? 'Atualize os metadados ou substitua o arquivo armazenado.'
          : 'Cadastre um link externo, arquivo PDF ou página HTML autocontida.'
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <TextField
          label="Título"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Ex.: Revista do 4º trimestre"
          required
          disabled={enviando}
        />

        <div className="flex flex-col gap-1">
          <TextArea
            label="Descrição (opcional)"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Resumo breve sobre o conteúdo do material"
            disabled={enviando}
          />
          <p className="text-xs text-[var(--color-text-muted)]">
            Aceita Markdown básico (negrito, itálico, títulos, listas, links e citações).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as CategoriaMaterial)}
            disabled={enviando}
            options={[
              { value: 'REVISTA', label: 'Revista' },
              { value: 'VIDEO', label: 'Vídeo' },
              { value: 'EBOOK', label: 'E-book' },
            ]}
          />

          <Select
            label="Tipo de conteúdo"
            value={tipoConteudo}
            onChange={(e) => handleChangeTipo(e.target.value as TipoConteudoMaterial)}
            disabled={enviando}
            options={[
              { value: 'LINK', label: 'Link externo' },
              { value: 'PDF', label: 'PDF (até 10 MB)' },
              { value: 'PAGINA', label: 'Página HTML (até 2 MB, UTF-8)' },
            ]}
          />
        </div>

        {/* Campo específico por tipo de conteúdo */}
        {tipoConteudo === 'LINK' ? (
          <TextField
            label="URL do conteúdo (http:// ou https://)"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            hint="Use apenas endereços públicos HTTP ou HTTPS."
            required
            disabled={enviando}
          />
        ) : (
          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
              {tipoConteudo === 'PDF' ? (
                <FileText className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
              ) : (
                <FileCode2 className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
              )}
              <span>
                {tipoConteudo === 'PDF'
                  ? 'Arquivo PDF (máximo 10 MB)'
                  : 'Arquivo HTML (máximo 2 MB, UTF-8)'}
              </span>
            </div>

            {ehEdicao && material && material.tipoConteudo === tipoConteudo && material.nomeArquivo && (
              <p className="text-xs text-[var(--color-text-muted)]">
                Arquivo atual:{' '}
                <strong className="text-[var(--color-text)]">{material.nomeArquivo}</strong>
                {material.tamanhoBytes !== null && ` (${formatarTamanhoBytes(material.tamanhoBytes)})`}.{' '}
                {arquivo
                  ? 'O arquivo atual será substituído ao salvar.'
                  : 'Envie um novo arquivo apenas se desejar substituir.'}
              </p>
            )}

            {mudouEntreTiposArquivo && (
              <p className="text-xs font-medium text-[var(--badge-warning-text)] bg-[var(--badge-warning-bg)] border border-[var(--color-warning)] rounded-[var(--radius-sm)] px-3 py-2 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Ao mudar o tipo de conteúdo entre PDF e Página HTML, é obrigatório enviar um novo arquivo.
                </span>
              </p>
            )}

            <label className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-input)] bg-[var(--color-surface)] px-4 py-4 text-center cursor-pointer hover:bg-[var(--color-surface-muted)] transition-colors">
              <Upload className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--color-text)]">
                {arquivo
                  ? `Selecionado: ${arquivo.name} (${formatarTamanhoBytes(arquivo.size) ?? ''})`
                  : arquivoObrigatorio
                    ? 'Selecionar arquivo obrigatório'
                    : 'Selecionar novo arquivo (substituição opcional)'}
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">
                {tipoConteudo === 'PDF'
                  ? 'Formato .pdf · até 10 MB'
                  : 'Formato .html / .htm · UTF-8 · até 2 MB'}
              </span>
              <input
                type="file"
                accept={tipoConteudo === 'PDF' ? '.pdf,application/pdf' : '.html,.htm,text/html'}
                onChange={handleSelectFile}
                disabled={enviando || validandoArquivo}
                className="sr-only"
              />
            </label>

            <TextField
              label="Nome do arquivo"
              value={nomeArquivo}
              onChange={(e) => setNomeArquivo(e.target.value)}
              placeholder={tipoConteudo === 'PDF' ? 'licao-01.pdf' : 'estudo-01.html'}
              hint="Usado na identificação e no download do arquivo."
              required
              disabled={enviando}
            />
          </div>
        )}

        <TextField
          label="URL de preview (opcional)"
          type="url"
          value={previewUrl}
          onChange={(e) => setPreviewUrl(e.target.value)}
          placeholder="https://..."
          hint="Imagem de capa opcional (http:// ou https://)."
          disabled={enviando}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <TextField
            label="Ordem de exibição"
            type="number"
            min={0}
            step={1}
            value={ordem}
            onChange={(e) => setOrdem(e.target.value)}
            required
            disabled={enviando}
          />

          <label className="flex items-start gap-2.5 pt-2 sm:pt-6 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              disabled={enviando}
              className="mt-0.5 w-4 h-4 accent-[var(--color-primary)] cursor-pointer"
            />
            <span className="text-sm text-[var(--color-text)]">
              <strong className="font-semibold">Material ativo</strong>
              <span className="block text-xs text-[var(--color-text-muted)]">
                A listagem exibe apenas materiais ativos.
              </span>
            </span>
          </label>
        </div>

        {ehEdicao && !ativo && (
          <p className="text-xs text-[var(--color-text-muted)] flex items-start gap-1.5">
            <Globe className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Ao salvar como inativo, este item deixará de aparecer em GET /materiais (não há listagem de inativos no servidor).
            </span>
          </p>
        )}

        {erroForm && (
          <p role="alert" className="text-sm font-medium text-[var(--color-error)]">
            {erroForm}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={enviando}
          >
            Cancelar
          </Button>
          <Button type="submit" loading={enviando || validandoArquivo}>
            {ehEdicao ? 'Salvar alterações' : 'Cadastrar material'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
