import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, FileCode2, FileText, Loader2 } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ErroApiException } from '../api/cliente';
import { apiListarMateriais, apiObterConteudoMaterial } from '../api/endpoints';
import type { MaterialResponse } from '../api/tipos';
import { PdfViewer } from '../components/materiais/PdfViewer';
import { Button } from '../components/ui/Button';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';
import { PageHeader } from '../components/ui/PageHeader';
import { ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../context/AuthContext';
import { formatarMensagemErro } from '../mensagens';
import {
  extrairNomeArquivoContentDisposition,
  formatarTamanhoBytes,
  injetarCspHtml,
  rotuloCategoriaMaterial,
  rotuloTipoConteudoMaterial,
  validarUrlHttpEstrita,
} from '../utils/materiaisHelpers';

type ModoVisualizacao = 'pdf' | 'pagina' | 'link';

export function MateriaisVisualizadorPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { usuario } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [material, setMaterial] = useState<MaterialResponse | null>(null);
  const [modo, setModo] = useState<ModoVisualizacao | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [htmlSeguro, setHtmlSeguro] = useState<string | null>(null);
  const [nomeDownload, setNomeDownload] = useState<string>('material');
  const [mimeDownload, setMimeDownload] = useState<string>('application/octet-stream');
  const [carregando, setCarregando] = useState(true);
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState<{
    mensagem: string;
    requestId?: string | null;
    status?: number;
  } | null>(null);

  const blobUrlsRef = useRef<Set<string>>(new Set());
  const rawBytesRef = useRef<Uint8Array | null>(null);
  const nomeDownloadRef = useRef(nomeDownload);
  const mimeDownloadRef = useRef(mimeDownload);
  const autenticado = Boolean(usuario);

  useEffect(() => {
    nomeDownloadRef.current = nomeDownload;
  }, [nomeDownload]);

  useEffect(() => {
    mimeDownloadRef.current = mimeDownload;
  }, [mimeDownload]);

  // Garantir revogação de qualquer Blob URL temporária ao desmontar
  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const carregar = useCallback(async () => {
    if (!id) {
      setErro({ mensagem: 'Material não identificado.' });
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro(null);
    setPdfBytes(null);
    setHtmlSeguro(null);
    setModo(null);
    rawBytesRef.current = null;

    try {
      // Busca metadados no catálogo público (sem depender de token/cookies para visitantes)
      let meta: MaterialResponse | null = null;
      try {
        const lista = await apiListarMateriais(autenticado);
        meta = Array.isArray(lista) ? (lista.find((m) => m.id === id) ?? null) : null;
      } catch {
        // Segue para tentar carregar o conteúdo diretamente; erro definitivo será tratado abaixo
      }
      setMaterial(meta);

      if (meta && meta.tipoConteudo === 'LINK') {
        setModo('link');
        setCarregando(false);
        return;
      }

      const resposta = await apiObterConteudoMaterial(id, autenticado);
      const contentType = (resposta.headers.get('Content-Type') ?? '').toLowerCase();
      const contentDisposition = resposta.headers.get('Content-Disposition');

      const ehPdf =
        meta?.tipoConteudo === 'PDF' || contentType.includes('application/pdf');
      const ehHtml =
        meta?.tipoConteudo === 'PAGINA' || contentType.includes('text/html');

      const fallbackNome =
        meta?.nomeArquivo || (ehPdf ? `material-${id}.pdf` : `material-${id}.html`);
      const nomeFinal = extrairNomeArquivoContentDisposition(contentDisposition, fallbackNome);
      setNomeDownload(nomeFinal);

      if (ehPdf) {
        const arrayBuf = await resposta.arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);
        rawBytesRef.current = bytes;
        setMimeDownload('application/pdf');
        setPdfBytes(bytes);
        setModo('pdf');
      } else if (ehHtml) {
        const arrayBuf = await resposta.arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);
        rawBytesRef.current = bytes;
        const texto = new TextDecoder('utf-8').decode(bytes);
        setMimeDownload('text/html;charset=utf-8');
        setHtmlSeguro(injetarCspHtml(texto));
        setModo('pagina');
      } else {
        setErro({
          mensagem: 'Este conteúdo não está em um formato compatível com o visualizador interno (PDF ou HTML).',
        });
      }
    } catch (err) {
      if (err instanceof ErroApiException) {
        const mensagem =
          err.status === 404
            ? 'Este material não está disponível ou foi desativado.'
            : formatarMensagemErro(err.codigo, err.detalhes, err.message);
        setErro({
          mensagem,
          requestId: err.requestId,
          status: err.status,
        });
      } else {
        setErro({ mensagem: formatarMensagemErro('ERRO_INTERNO') });
      }
    } finally {
      setCarregando(false);
    }
  }, [id, autenticado]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const baixarConteudoAutenticado = useCallback(() => {
    const bytes = rawBytesRef.current;
    if (!bytes) return;
    setBaixando(true);
    try {
      const copia = bytes.slice(0);
      const blob = new Blob([copia], { type: mimeDownloadRef.current });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlsRef.current.add(blobUrl);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = nomeDownloadRef.current;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
        blobUrlsRef.current.delete(blobUrl);
      }, 1500);
    } catch {
      mostrarToast('Não foi possível baixar o arquivo.', 'erro');
    } finally {
      setBaixando(false);
    }
  }, [mostrarToast]);

  const aoNotificarViewer = useCallback(
    (msg: string, tipo: 'sucesso' | 'erro' | 'aviso') => {
      mostrarToast(msg, tipo);
    },
    [mostrarToast]
  );

  function abrirLinkExterno() {
    const url = material?.url?.trim() ?? '';
    if (!validarUrlHttpEstrita(url)) {
      mostrarToast('Link de material inválido.', 'erro');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const subtitulo = material
    ? [
        rotuloCategoriaMaterial(material.categoria),
        rotuloTipoConteudoMaterial(material.tipoConteudo),
        material.nomeArquivo,
        formatarTamanhoBytes(material.tamanhoBytes),
      ]
        .filter(Boolean)
        .join(' · ')
    : nomeDownload;

  return (
    <div className="space-y-5">
      <PageHeader
        titulo={material?.titulo ?? 'Visualizar material'}
        subtitulo={subtitulo}
        voltarPara="/materiais"
        acoes={
          modo === 'pagina' ? (
            <Button variant="secondary" size="sm" onClick={baixarConteudoAutenticado} loading={baixando}>
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Baixar HTML</span>
            </Button>
          ) : undefined
        }
      />

      {material?.descricao?.trim() && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 max-w-3xl">
          <MarkdownRenderer content={material.descricao} variant="default" />
        </div>
      )}

      {carregando ? (
        <div
          role="status"
          className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-12 flex flex-col items-center justify-center gap-3 text-[var(--color-text-muted)]"
        >
          <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
          <p className="text-sm font-medium">Carregando conteúdo do material…</p>
        </div>
      ) : erro ? (
        erro.status === 401 && !usuario ? (
          <div className="space-y-4">
            <ErrorState
              mensagem="Este material exige autenticação para visualização."
              requestId={erro.requestId}
            />
            <div className="flex justify-center">
              <Button
                onClick={() =>
                  navigate('/entrar', {
                    state: { de: `${location.pathname}${location.search}` },
                  })
                }
              >
                Entrar no sistema
              </Button>
            </div>
          </div>
        ) : (
          <ErrorState
            mensagem={erro.mensagem}
            requestId={erro.requestId}
            aoTentarNovamente={() => void carregar()}
          />
        )
      ) : modo === 'link' && material ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center flex flex-col items-center gap-4">
          <ExternalLink className="w-10 h-10 text-[var(--color-primary)]" aria-hidden="true" />
          <div className="space-y-1 max-w-md">
            <h2 className="text-lg font-bold text-[var(--color-text)]">Este material é um link externo</h2>
            <p className="text-sm text-[var(--color-text-muted)] break-all">{material.url}</p>
          </div>
          <Button onClick={abrirLinkExterno}>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            Abrir link em nova aba
          </Button>
        </div>
      ) : modo === 'pdf' && pdfBytes ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <FileText className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>
              {usuario
                ? 'Documento PDF exibido no leitor integrado'
                : 'Documento PDF público exibido no leitor integrado'}
            </span>
          </div>
          <PdfViewer
            bytes={pdfBytes}
            nomeArquivo={nomeDownload}
            tituloDocumento={material?.titulo ?? nomeDownload}
            aoBaixar={baixarConteudoAutenticado}
            baixando={baixando}
            aoNotificar={aoNotificarViewer}
          />
        </div>
      ) : modo === 'pagina' && htmlSeguro !== null ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <FileCode2 className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>Página HTML exibida em ambiente isolado (sem execução de scripts)</span>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white overflow-hidden shadow-[var(--shadow-sm)]">
            <iframe
              sandbox=""
              srcDoc={htmlSeguro}
              title={material?.titulo ?? nomeDownload}
              className="w-full h-[72vh] min-h-[460px] border-0 bg-white block"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
