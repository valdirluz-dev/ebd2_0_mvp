import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  MoveHorizontal,
  Plus,
  Printer,
  RotateCw,
} from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ASPECT_RATIO_PADRAO_PDF,
  BUFFER_PAGINAS_VIZINHAS,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  ajustarZoomPdf,
  calcularAlturaEstimadaPagina,
  calcularLarguraRenderizacao,
  calcularPaginaVisivelPorScroll,
  calcularPaginasAtivas,
  deveAtualizarLarguraContainer,
  formatarPercentualZoom,
  limitarDpr,
  limitarPagina,
  normalizarAspectRatio,
  rotacionar90,
  type RotacaoPdf,
} from '../../utils/pdfViewerHelpers';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Objetos e estados estáticos no escopo de módulo para evitar recriação entre renders
const OPCOES_DOCUMENTO = { disableAutoFetch: false };
const DEBOUNCE_RESIZE_MS = 100;
const DEBOUNCE_LARGURA_RENDER_MS = 180;
const ROOT_MARGIN_LAZY = '900px 0px';

const LOADING_DOCUMENTO = (
  <div
    role="status"
    className="min-h-[360px] flex flex-col items-center justify-center gap-3 text-[#f1f3f4]"
  >
    <Loader2 className="w-8 h-8 animate-spin text-[#8ab4f8]" aria-hidden="true" />
    <p className="text-sm font-medium">Carregando documento PDF…</p>
  </div>
);

const NO_DATA_DOCUMENTO = (
  <div className="min-h-[360px] flex flex-col items-center justify-center gap-2 text-[#dadce0]">
    <p className="text-sm font-medium">Nenhum arquivo PDF disponível.</p>
  </div>
);

function erroFoiCancelamento(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const nome = 'name' in err ? String((err as { name?: unknown }).name ?? '') : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message ?? '') : '';
  return (
    nome === 'RenderingCancelledException' ||
    nome === 'AbortException' ||
    msg.includes('Rendering cancelled')
  );
}

interface PdfPageItemProps {
  pageNumber: number;
  ativa: boolean;
  larguraVisual: number;
  larguraCommitada: number;
  aspectRatio: number;
  rotacao: RotacaoPdf;
  dpr: number;
  onRegistrarRef: (pagina: number, el: HTMLDivElement | null) => void;
  onAtualizarAspectRatio: (pagina: number, ratio: number) => void;
}

const PdfPageItem = React.memo(function PdfPageItem({
  pageNumber,
  ativa,
  larguraVisual,
  larguraCommitada,
  aspectRatio,
  rotacao,
  dpr,
  onRegistrarRef,
  onAtualizarAspectRatio,
}: PdfPageItemProps) {
  const snapshotCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const temSnapshotRef = useRef(false);
  const ultimaRotacaoRef = useRef<RotacaoPdf>(rotacao);
  const chaveRenderizadaRef = useRef<string | null>(null);

  const [temSnapshot, setTemSnapshot] = useState(false);
  const [livePronto, setLivePronto] = useState(false);
  const [chaveRenderizada, setChaveRenderizada] = useState<string | null>(null);
  const [erroPagina, setErroPagina] = useState(false);

  const chaveAlvo = `${larguraCommitada}-${rotacao}`;
  const alturaVisual = calcularAlturaEstimadaPagina(larguraVisual, aspectRatio, rotacao);

  const setContainerRef = useCallback(
    (el: HTMLDivElement | null) => {
      onRegistrarRef(pageNumber, el);
    },
    [onRegistrarRef, pageNumber]
  );

  // Limpa o canvas snapshot quando a página sai da janela ativa ou desmonta (economia de memória)
  useEffect(() => {
    if (ativa) return;
    const snap = snapshotCanvasRef.current;
    if (snap && (snap.width > 0 || snap.height > 0)) {
      snap.width = 0;
      snap.height = 0;
    }
    temSnapshotRef.current = false;
    chaveRenderizadaRef.current = null;
    setTemSnapshot(false);
    setLivePronto(false);
    setChaveRenderizada(null);
    setErroPagina(false);
  }, [ativa]);

  useEffect(() => {
    return () => {
      const snap = snapshotCanvasRef.current;
      if (snap) {
        snap.width = 0;
        snap.height = 0;
      }
    };
  }, []);

  // Quando a rotação muda, o snapshot anterior deixa de corresponder à orientação atual
  useEffect(() => {
    if (ultimaRotacaoRef.current === rotacao) return;
    ultimaRotacaoRef.current = rotacao;
    const snap = snapshotCanvasRef.current;
    if (snap) {
      snap.width = 0;
      snap.height = 0;
    }
    temSnapshotRef.current = false;
    chaveRenderizadaRef.current = null;
    setTemSnapshot(false);
    setLivePronto(false);
    setChaveRenderizada(null);
    setErroPagina(false);
  }, [rotacao]);

  // Se a largura de renderização mudar enquanto há snapshot, mantém o snapshot visível durante o novo render
  useEffect(() => {
    if (!ativa) return;
    if (chaveRenderizadaRef.current && chaveRenderizadaRef.current !== chaveAlvo) {
      setLivePronto(false);
      setErroPagina(false);
    }
  }, [ativa, chaveAlvo]);

  const aoCarregarPagina = useCallback(
    (page: { originalWidth: number; originalHeight: number }) => {
      const ratio = normalizarAspectRatio(page.originalWidth, page.originalHeight);
      onAtualizarAspectRatio(pageNumber, ratio);
    },
    [onAtualizarAspectRatio, pageNumber]
  );

  const aoRenderizarPagina = useCallback(() => {
    const live = liveCanvasRef.current;
    const snap = snapshotCanvasRef.current;
    if (live && snap && live.width > 0 && live.height > 0) {
      if (snap.width !== live.width || snap.height !== live.height) {
        snap.width = live.width;
        snap.height = live.height;
      }
      const ctx = snap.getContext('2d');
      if (ctx) {
        ctx.drawImage(live, 0, 0);
        temSnapshotRef.current = true;
        setTemSnapshot(true);
      }
    }
    chaveRenderizadaRef.current = chaveAlvo;
    setChaveRenderizada(chaveAlvo);
    setLivePronto(true);
    setErroPagina(false);
  }, [chaveAlvo]);

  const aoErroRenderizacao = useCallback((err: Error) => {
    if (erroFoiCancelamento(err)) return;
    if (!temSnapshotRef.current) {
      setErroPagina(true);
    }
  }, []);

  const fallbackErro = useMemo(
    () => (
      <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#c5221f] bg-white">
        Não foi possível renderizar a página {pageNumber}.
      </div>
    ),
    [pageNumber]
  );

  const mostrarCanvasSnapshot = ativa && temSnapshot;
  const mostrarLiveCanvas = ativa && livePronto && chaveRenderizada === chaveAlvo;

  return (
    <div
      ref={setContainerRef}
      data-page-number={pageNumber}
      style={{
        width: `${larguraVisual}px`,
        height: `${alturaVisual}px`,
      }}
      className="relative bg-white shadow-[0_2px_12px_rgba(0,0,0,0.45)] mx-auto max-w-none overflow-hidden shrink-0"
    >
      {/* Camada de preservação visual (double-buffer): permanece visível durante redimensionamento, zoom e tela cheia */}
      <canvas
        ref={snapshotCanvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full block pointer-events-none transition-opacity duration-150 ${
          mostrarCanvasSnapshot ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Placeholder discreto enquanto a página está fora da janela ou na 1ª renderização */}
      {(!ativa || (!temSnapshot && !livePronto && !erroPagina)) && (
        <div
          aria-hidden={!ativa}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white text-[#5f6368] select-none pointer-events-none"
        >
          {ativa && (
            <Loader2 className="w-5 h-5 animate-spin text-[#1a73e8]" aria-hidden="true" />
          )}
          <span className="text-xs font-medium text-[#80868b]">Página {pageNumber}</span>
        </div>
      )}

      {/* Erro apenas se a página nunca foi renderizada com sucesso */}
      {ativa && erroPagina && !temSnapshot && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-[#c5221f] bg-white">
          Não foi possível renderizar a página {pageNumber}.
        </div>
      )}

      {/* Camada ativa do React-PDF (montada apenas para páginas na janela visível + buffer) */}
      {ativa && (
        <div
          className={`absolute inset-0 [&_.react-pdf__Page]:!w-full [&_.react-pdf__Page]:!h-full [&_.react-pdf__Page]:!bg-transparent [&_.react-pdf__Page__canvas]:!w-full [&_.react-pdf__Page__canvas]:!h-full [&_.react-pdf__Page__canvas]:!block transition-opacity duration-150 ${
            mostrarLiveCanvas ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <Page
            pageNumber={pageNumber}
            width={larguraCommitada}
            rotate={rotacao}
            devicePixelRatio={dpr}
            canvasRef={liveCanvasRef}
            renderTextLayer={false}
            renderAnnotationLayer={false}
            loading={null}
            error={fallbackErro}
            onLoadSuccess={aoCarregarPagina}
            onRenderSuccess={aoRenderizarPagina}
            onRenderError={aoErroRenderizacao}
          />
        </div>
      )}
    </div>
  );
});

export interface PdfViewerProps {
  bytes: Uint8Array;
  nomeArquivo: string;
  tituloDocumento?: string;
  aoBaixar: () => void;
  baixando?: boolean;
  aoNotificar?: (mensagem: string, tipo: 'sucesso' | 'erro' | 'aviso') => void;
}

function PdfViewerInner({
  bytes,
  nomeArquivo,
  tituloDocumento,
  aoBaixar,
  baixando = false,
  aoNotificar,
}: PdfViewerProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const intersectionObserverRef = useRef<IntersectionObserver | null>(null);
  const paginasObservadasRef = useRef<Set<number>>(new Set());
  const rolagemProgramaticaRef = useRef(false);
  const timerRolagemRef = useRef<number | null>(null);
  const rafScrollRef = useRef<number | null>(null);
  const rafResizeRef = useRef<number | null>(null);
  const timerResizeRef = useRef<number | null>(null);
  const timerCommitLarguraRef = useRef<number | null>(null);
  const ancoraTelaCheiaRef = useRef<{ pagina: number; fracao: number } | null>(null);
  const ancoraLayoutRef = useRef<{ pagina: number; fracao: number } | null>(null);
  const iframePrintRef = useRef<HTMLIFrameElement | null>(null);
  const printBlobUrlRef = useRef<string | null>(null);
  const paginaAtualRef = useRef(1);
  const totalPaginasRef = useRef(0);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);

  const [totalPaginas, setTotalPaginas] = useState(0);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [paginaInput, setPaginaInput] = useState('1');
  const [escala, setEscala] = useState(1);
  const [ajustarLargura, setAjustarLargura] = useState(true);
  const [rotacao, setRotacao] = useState<RotacaoPdf>(0);
  const [larguraContainer, setLarguraContainer] = useState(720);
  const [aspectRatioPadrao, setAspectRatioPadrao] = useState(ASPECT_RATIO_PADRAO_PDF);
  const [aspectRatiosPorPagina, setAspectRatiosPorPagina] = useState<Map<number, number>>(
    () => new Map()
  );
  const [paginasObservadas, setPaginasObservadas] = useState<number[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [imprimindo, setImprimindo] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);

  const dpr = useMemo(
    () => limitarDpr(typeof window !== 'undefined' ? window.devicePixelRatio : 1),
    []
  );

  // Cópia estável dos bytes para o worker do PDF.js sem destacar o buffer usado no download/impressão
  const arquivoMemo = useMemo(() => ({ data: bytes.slice(0) }), [bytes]);

  const larguraRenderVisual = useMemo(
    () => calcularLarguraRenderizacao(larguraContainer, escala, ajustarLargura),
    [larguraContainer, escala, ajustarLargura]
  );

  // Largura efetiva enviada ao <Page>: atualiza imediatamente no mount e com debounce após resize/zoom/tela cheia
  const [larguraCommitada, setLarguraCommitada] = useState(larguraRenderVisual);
  const larguraCommitadaInicializadaRef = useRef(false);

  useEffect(() => {
    if (!larguraCommitadaInicializadaRef.current) {
      larguraCommitadaInicializadaRef.current = true;
      setLarguraCommitada(larguraRenderVisual);
      return;
    }

    if (timerCommitLarguraRef.current !== null) {
      window.clearTimeout(timerCommitLarguraRef.current);
    }

    timerCommitLarguraRef.current = window.setTimeout(() => {
      timerCommitLarguraRef.current = null;
      setLarguraCommitada((atual) =>
        deveAtualizarLarguraContainer(atual, larguraRenderVisual, 4)
          ? larguraRenderVisual
          : atual
      );
    }, DEBOUNCE_LARGURA_RENDER_MS);

    return () => {
      if (timerCommitLarguraRef.current !== null) {
        window.clearTimeout(timerCommitLarguraRef.current);
        timerCommitLarguraRef.current = null;
      }
    };
  }, [larguraRenderVisual]);

  useEffect(() => {
    paginaAtualRef.current = paginaAtual;
  }, [paginaAtual]);

  useEffect(() => {
    totalPaginasRef.current = totalPaginas;
  }, [totalPaginas]);

  const medirLarguraDisponivel = useCallback((): number => {
    const el = scrollAreaRef.current;
    if (!el) return 0;
    const estilos = window.getComputedStyle(el);
    const padX =
      Number.parseFloat(estilos.paddingLeft || '0') +
      Number.parseFloat(estilos.paddingRight || '0');
    return Math.max(240, Math.floor(el.clientWidth - padX - 4));
  }, []);

  const capturarAncoraLeitura = useCallback((): { pagina: number; fracao: number } | null => {
    const container = scrollAreaRef.current;
    if (!container || totalPaginasRef.current <= 0) return null;
    const pagAtual = paginaAtualRef.current;
    const elPag = pageRefs.current.get(pagAtual);
    const fracao =
      elPag && elPag.offsetHeight > 0
        ? Math.max(
            0,
            Math.min(1, (container.scrollTop - elPag.offsetTop + 16) / elPag.offsetHeight)
          )
        : 0;
    return { pagina: pagAtual, fracao };
  }, []);

  const aplicarNovaLargura = useCallback(
    (imediato = false) => {
      const nova = medirLarguraDisponivel();
      if (nova <= 0) return;

      const atualizar = () => {
        setLarguraContainer((atual) => {
          if (!deveAtualizarLarguraContainer(atual, nova)) return atual;
          if (!ancoraTelaCheiaRef.current && !ancoraLayoutRef.current) {
            ancoraLayoutRef.current = capturarAncoraLeitura();
          }
          return nova;
        });
      };

      if (imediato) {
        if (timerResizeRef.current !== null) {
          window.clearTimeout(timerResizeRef.current);
          timerResizeRef.current = null;
        }
        atualizar();
        return;
      }

      if (timerResizeRef.current !== null) {
        window.clearTimeout(timerResizeRef.current);
      }
      timerResizeRef.current = window.setTimeout(() => {
        timerResizeRef.current = null;
        atualizar();
      }, DEBOUNCE_RESIZE_MS);
    },
    [medirLarguraDisponivel, capturarAncoraLeitura]
  );

  // Limpar timers, observers, iframe e Blob URL temporário ao desmontar
  useEffect(() => {
    return () => {
      if (timerRolagemRef.current !== null) window.clearTimeout(timerRolagemRef.current);
      if (rafScrollRef.current !== null) window.cancelAnimationFrame(rafScrollRef.current);
      if (rafResizeRef.current !== null) window.cancelAnimationFrame(rafResizeRef.current);
      if (timerResizeRef.current !== null) window.clearTimeout(timerResizeRef.current);
      if (timerCommitLarguraRef.current !== null) {
        window.clearTimeout(timerCommitLarguraRef.current);
      }
      if (intersectionObserverRef.current) {
        intersectionObserverRef.current.disconnect();
        intersectionObserverRef.current = null;
      }
      if (iframePrintRef.current) {
        iframePrintRef.current.remove();
        iframePrintRef.current = null;
      }
      if (printBlobUrlRef.current) {
        URL.revokeObjectURL(printBlobUrlRef.current);
        printBlobUrlRef.current = null;
      }
      pdfDocRef.current = null;
    };
  }, []);

  // Único ResizeObserver estável (não é recriado ao entrar/sair de tela cheia)
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;

    aplicarNovaLargura(true);

    const observer = new ResizeObserver(() => {
      if (rafResizeRef.current !== null) {
        window.cancelAnimationFrame(rafResizeRef.current);
      }
      rafResizeRef.current = window.requestAnimationFrame(() => {
        rafResizeRef.current = null;
        aplicarNovaLargura(false);
      });
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [aplicarNovaLargura]);

  // Captura âncora de leitura antes de alternar tela cheia para manter o usuário no mesmo ponto
  const alternarTelaCheia = useCallback(() => {
    ancoraTelaCheiaRef.current = capturarAncoraLeitura();
    setTelaCheia((ativo) => !ativo);
  }, [capturarAncoraLeitura]);

  // Restaura âncora de leitura após redimensionamento, zoom ou rotação
  useEffect(() => {
    const ancora = ancoraLayoutRef.current;
    if (!ancora || ancoraTelaCheiaRef.current) return;
    ancoraLayoutRef.current = null;
    const raf = window.requestAnimationFrame(() => {
      const container = scrollAreaRef.current;
      const elPag = pageRefs.current.get(ancora.pagina);
      if (container && elPag) {
        container.scrollTop = Math.max(
          0,
          elPag.offsetTop - 16 + ancora.fracao * elPag.offsetHeight
        );
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [larguraRenderVisual, rotacao]);

  // Travar rolagem da página, permitir sair da tela cheia com Escape e restaurar âncora imediatamente
  useEffect(() => {
    if (ancoraTelaCheiaRef.current) {
      const ancora = ancoraTelaCheiaRef.current;
      ancoraTelaCheiaRef.current = null;
      const raf1 = window.requestAnimationFrame(() => {
        aplicarNovaLargura(true);
        window.requestAnimationFrame(() => {
          const container = scrollAreaRef.current;
          const elPag = pageRefs.current.get(ancora.pagina);
          if (container && elPag) {
            container.scrollTop = Math.max(
              0,
              elPag.offsetTop - 16 + ancora.fracao * elPag.offsetHeight
            );
          }
        });
      });
      if (!telaCheia) {
        return () => window.cancelAnimationFrame(raf1);
      }
    }

    if (!telaCheia) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const aoPressionarTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        alternarTelaCheia();
      }
    };
    window.addEventListener('keydown', aoPressionarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener('keydown', aoPressionarTecla);
    };
  }, [telaCheia, alternarTelaCheia, aplicarNovaLargura]);

  // Único IntersectionObserver para renderização sob demanda das páginas visíveis (+ margem de pré-carregamento)
  useEffect(() => {
    const root = scrollAreaRef.current;
    if (!root || totalPaginas === 0) return;

    paginasObservadasRef.current.clear();

    const observer = new IntersectionObserver(
      (entries) => {
        let alterou = false;
        const conjunto = paginasObservadasRef.current;
        for (const entry of entries) {
          const numStr = (entry.target as HTMLElement).dataset.pageNumber;
          const num = numStr ? Number.parseInt(numStr, 10) : 0;
          if (!num) continue;
          if (entry.isIntersecting) {
            if (!conjunto.has(num)) {
              conjunto.add(num);
              alterou = true;
            }
          } else if (conjunto.delete(num)) {
            alterou = true;
          }
        }
        if (alterou) {
          setPaginasObservadas(Array.from(conjunto));
        }
      },
      {
        root,
        rootMargin: ROOT_MARGIN_LAZY,
        threshold: 0,
      }
    );

    intersectionObserverRef.current = observer;
    pageRefs.current.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
      if (intersectionObserverRef.current === observer) {
        intersectionObserverRef.current = null;
      }
    };
  }, [totalPaginas]);

  // Resetar controles apenas quando o arquivo PDF efetivamente muda
  useEffect(() => {
    setCarregando(true);
    setErro(null);
    setTotalPaginas(0);
    setPaginaAtual(1);
    setPaginaInput('1');
    setRotacao(0);
    setAspectRatioPadrao(ASPECT_RATIO_PADRAO_PDF);
    setAspectRatiosPorPagina(new Map());
    setPaginasObservadas([]);
    paginasObservadasRef.current.clear();
    pageRefs.current.clear();
    larguraCommitadaInicializadaRef.current = false;
    pdfDocRef.current = null;
  }, [bytes]);

  useEffect(() => {
    setPaginaInput(String(paginaAtual));
  }, [paginaAtual]);

  const registrarPageRef = useCallback((pagina: number, el: HTMLDivElement | null) => {
    const anterior = pageRefs.current.get(pagina);
    const observer = intersectionObserverRef.current;
    if (anterior && anterior !== el && observer) {
      observer.unobserve(anterior);
    }
    if (el) {
      pageRefs.current.set(pagina, el);
      if (observer) {
        observer.observe(el);
      }
    } else {
      pageRefs.current.delete(pagina);
    }
  }, []);

  const atualizarAspectRatio = useCallback((pagina: number, ratio: number) => {
    setAspectRatiosPorPagina((atual) => {
      const existente = atual.get(pagina);
      if (existente !== undefined && Math.abs(existente - ratio) < 0.01) {
        return atual;
      }
      const proximo = new Map(atual);
      proximo.set(pagina, ratio);
      return proximo;
    });
  }, []);

  // Sincronizar número da página atual durante a rolagem vertical com throttling via requestAnimationFrame
  const aoRolar = useCallback(() => {
    if (rolagemProgramaticaRef.current || totalPaginasRef.current <= 1) return;
    if (rafScrollRef.current !== null) return;

    rafScrollRef.current = window.requestAnimationFrame(() => {
      rafScrollRef.current = null;
      const container = scrollAreaRef.current;
      const total = totalPaginasRef.current;
      if (!container || total <= 1) return;

      const posicoes: Array<{ pagina: number; topo: number; altura: number }> = [];
      pageRefs.current.forEach((el, pagina) => {
        posicoes.push({
          pagina,
          topo: el.offsetTop,
          altura: el.offsetHeight,
        });
      });

      const visivel = calcularPaginaVisivelPorScroll(
        posicoes,
        container.scrollTop,
        container.clientHeight
      );
      setPaginaAtual((atual) => (atual === visivel ? atual : visivel));
    });
  }, []);

  const irParaPagina = useCallback((valor: number) => {
    const total = totalPaginasRef.current;
    if (total <= 0) return;
    const alvo = limitarPagina(valor, total);
    const distancia = Math.abs(alvo - paginaAtualRef.current);
    setPaginaAtual(alvo);
    setPaginaInput(String(alvo));

    const container = scrollAreaRef.current;
    const el = pageRefs.current.get(alvo);
    if (container && el) {
      const destinoTop = Math.max(0, el.offsetTop - 16);
      rolagemProgramaticaRef.current = true;
      if (timerRolagemRef.current !== null) {
        window.clearTimeout(timerRolagemRef.current);
        timerRolagemRef.current = null;
      }

      if (distancia > 2) {
        // Saltos distantes são instantâneos para precisão imediata e não acordar páginas intermediárias
        container.scrollTop = destinoTop;
        window.requestAnimationFrame(() => {
          rolagemProgramaticaRef.current = false;
        });
      } else {
        container.scrollTo({
          top: destinoTop,
          behavior: 'smooth',
        });
        timerRolagemRef.current = window.setTimeout(() => {
          rolagemProgramaticaRef.current = false;
        }, 450);
      }
    }
  }, []);

  const confirmarInputPagina = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const num = Number.parseInt(paginaInput, 10);
      if (Number.isFinite(num)) {
        irParaPagina(num);
      } else {
        setPaginaInput(String(paginaAtualRef.current));
      }
    },
    [paginaInput, irParaPagina]
  );

  const alterarZoom = useCallback(
    (delta: number) => {
      ancoraLayoutRef.current = capturarAncoraLeitura();
      setAjustarLargura(false);
      setEscala((atual) => ajustarZoomPdf(atual, delta));
    },
    [capturarAncoraLeitura]
  );

  const alternarAjustarLargura = useCallback(() => {
    ancoraLayoutRef.current = capturarAncoraLeitura();
    setAjustarLargura((ativo) => {
      if (!ativo) {
        setEscala(1);
        return true;
      }
      return false;
    });
  }, [capturarAncoraLeitura]);

  const rotacionarDocumento = useCallback(() => {
    ancoraLayoutRef.current = capturarAncoraLeitura();
    setRotacao((atual) => rotacionar90(atual));
  }, [capturarAncoraLeitura]);

  const aoCarregarDocumento = useCallback((pdf: PDFDocumentProxy) => {
    pdfDocRef.current = pdf;
    setTotalPaginas(pdf.numPages);
    setCarregando(false);
    setErro(null);

    // Captura a proporção real da primeira página para reservar altura precisa de todo o documento imediatamente
    void pdf
      .getPage(1)
      .then((primeira) => {
        if (pdfDocRef.current !== pdf) return;
        const vp = primeira.getViewport({ scale: 1 });
        const ratio = normalizarAspectRatio(vp.width, vp.height);
        setAspectRatioPadrao((atual) => (Math.abs(atual - ratio) < 0.01 ? atual : ratio));
      })
      .catch(() => {
        // Mantém fallback A4 padrão caso não seja possível inspecionar a página 1
      });
  }, []);

  const aoErroDocumento = useCallback(() => {
    setCarregando(false);
    setErro(
      'O arquivo PDF está corrompido ou não pôde ser interpretado pelo leitor. Tente baixá-lo para abrir localmente.'
    );
  }, []);

  const imprimirDocumento = useCallback(() => {
    if (imprimindo || totalPaginasRef.current === 0) return;
    setImprimindo(true);
    try {
      if (iframePrintRef.current) {
        iframePrintRef.current.remove();
        iframePrintRef.current = null;
      }
      if (printBlobUrlRef.current) {
        URL.revokeObjectURL(printBlobUrlRef.current);
        printBlobUrlRef.current = null;
      }

      const blob = new Blob([bytes.slice(0)], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      printBlobUrlRef.current = blobUrl;

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.src = blobUrl;

      let finalizado = false;
      const finalizar = () => {
        if (finalizado) return;
        finalizado = true;
        setImprimindo(false);
      };

      const fallbackTimer = window.setTimeout(finalizar, 4000);

      iframe.onload = () => {
        window.clearTimeout(fallbackTimer);
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          aoNotificar?.(
            'Não foi possível abrir a impressão automaticamente neste navegador. Baixe o PDF para imprimir.',
            'aviso'
          );
        } finally {
          finalizar();
          window.setTimeout(() => {
            if (printBlobUrlRef.current === blobUrl) {
              URL.revokeObjectURL(blobUrl);
              printBlobUrlRef.current = null;
            }
            if (iframePrintRef.current === iframe) {
              iframe.remove();
              iframePrintRef.current = null;
            }
          }, 60_000);
        }
      };

      iframe.onerror = () => {
        window.clearTimeout(fallbackTimer);
        finalizar();
        aoNotificar?.('Não foi possível preparar o arquivo para impressão.', 'erro');
      };

      iframePrintRef.current = iframe;
      document.body.appendChild(iframe);
    } catch {
      setImprimindo(false);
      aoNotificar?.('Não foi possível preparar o arquivo para impressão.', 'erro');
    }
  }, [imprimindo, bytes, aoNotificar]);

  const paginasAtivas = useMemo(
    () =>
      calcularPaginasAtivas(
        paginaAtual,
        totalPaginas,
        paginasObservadas,
        BUFFER_PAGINAS_VIZINHAS
      ),
    [paginaAtual, totalPaginas, paginasObservadas]
  );

  const paginasArray = useMemo(
    () => Array.from({ length: totalPaginas }, (_, idx) => idx + 1),
    [totalPaginas]
  );

  const nomeExibicao = tituloDocumento?.trim() || nomeArquivo;
  const controlesDesabilitados = carregando || Boolean(erro) || totalPaginas === 0;

  const btnIconeClasse =
    'inline-flex items-center justify-center w-8 h-8 rounded text-[#e8eaed] hover:bg-white/10 active:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer shrink-0';

  return (
    <div
      className={
        telaCheia
          ? 'fixed inset-0 z-50 w-screen h-[100dvh] flex flex-col rounded-none border-0 bg-[#525659]'
          : 'rounded-[var(--radius-lg)] overflow-hidden border border-[#202124] bg-[#525659] shadow-[var(--shadow-md)]'
      }
    >
      {/* Barra superior escura inspirada no Chrome PDF Viewer */}
      <div
        role="toolbar"
        aria-label="Controles do leitor de PDF"
        className="bg-[#323639] text-[#f1f3f4] border-b border-[#202124] px-3 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 shrink-0"
      >
        {/* Esquerda: nome do documento */}
        <div className="flex items-center gap-2 min-w-0 flex-1 basis-[180px] max-w-full sm:max-w-[30%]">
          <FileText className="w-4 h-4 text-[#8ab4f8] shrink-0" aria-hidden="true" />
          <span
            className="text-sm font-medium text-[#f1f3f4] truncate"
            title={nomeArquivo}
          >
            {nomeExibicao}
          </span>
        </div>

        {/* Centro: navegação de página, zoom, ajustar à largura e rotação */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-0.5 sm:gap-2 order-3 sm:order-2 w-full sm:w-auto">
          {/* Paginação */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => irParaPagina(paginaAtual - 1)}
              disabled={controlesDesabilitados || paginaAtual <= 1}
              aria-label="Página anterior"
              title="Página anterior"
              className={btnIconeClasse}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <form onSubmit={confirmarInputPagina} className="flex items-center gap-1 text-xs">
              <label htmlFor="pdf-pagina-input" className="sr-only">
                Número da página
              </label>
              <input
                id="pdf-pagina-input"
                type="text"
                inputMode="numeric"
                disabled={controlesDesabilitados}
                value={paginaInput}
                onChange={(e) => setPaginaInput(e.target.value.replace(/\D/g, ''))}
                onBlur={() => {
                  const num = Number.parseInt(paginaInput, 10);
                  if (Number.isFinite(num)) irParaPagina(num);
                  else setPaginaInput(String(paginaAtual));
                }}
                className="w-9 sm:w-11 h-7 rounded bg-[#202124] border border-[#5f6368] text-center text-xs font-medium text-[#f1f3f4] tabular-nums focus:outline-none focus:border-[#8ab4f8] disabled:opacity-50"
              />
              <span className="text-[#bdc1c6] tabular-nums whitespace-nowrap">
                / {totalPaginas || '—'}
              </span>
            </form>

            <button
              type="button"
              onClick={() => irParaPagina(paginaAtual + 1)}
              disabled={controlesDesabilitados || paginaAtual >= totalPaginas}
              aria-label="Próxima página"
              title="Próxima página"
              className={btnIconeClasse}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <span className="hidden md:block h-5 w-px bg-[#5f6368]/70 mx-0.5" aria-hidden="true" />

          {/* Controle de zoom */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => alterarZoom(-ZOOM_STEP)}
              disabled={controlesDesabilitados || (!ajustarLargura && escala <= ZOOM_MIN)}
              aria-label="Diminuir zoom"
              title="Diminuir zoom"
              className={btnIconeClasse}
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>

            <span
              aria-live="polite"
              className="inline-flex items-center justify-center min-w-[42px] sm:min-w-[48px] h-7 px-1.5 sm:px-2 rounded bg-[#202124] border border-[#5f6368]/60 text-xs font-medium text-[#f1f3f4] tabular-nums"
            >
              {ajustarLargura ? 'Larg.' : formatarPercentualZoom(escala)}
            </span>

            <button
              type="button"
              onClick={() => alterarZoom(ZOOM_STEP)}
              disabled={controlesDesabilitados || (!ajustarLargura && escala >= ZOOM_MAX)}
              aria-label="Aumentar zoom"
              title="Aumentar zoom"
              className={btnIconeClasse}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <span className="hidden md:block h-5 w-px bg-[#5f6368]/70 mx-0.5" aria-hidden="true" />

          {/* Ajustar à largura e Rotacionar */}
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={alternarAjustarLargura}
              disabled={controlesDesabilitados}
              aria-pressed={ajustarLargura}
              aria-label="Ajustar à largura"
              title="Ajustar à largura"
              className={`inline-flex items-center gap-1.5 h-8 px-2 rounded text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none shrink-0 ${
                ajustarLargura
                  ? 'bg-[#8ab4f8]/25 text-[#8ab4f8] border border-[#8ab4f8]/40'
                  : 'text-[#e8eaed] hover:bg-white/10 border border-transparent'
              }`}
            >
              <MoveHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Ajustar</span>
            </button>

            <button
              type="button"
              onClick={rotacionarDocumento}
              disabled={controlesDesabilitados}
              aria-label={`Rotacionar 90 graus (atual: ${rotacao}°)`}
              title={`Rotacionar 90° (atual: ${rotacao}°)`}
              className={btnIconeClasse}
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Direita: Baixar, Imprimir e Tela cheia */}
        <div className="flex items-center gap-1 order-2 sm:order-3 shrink-0">
          <button
            type="button"
            onClick={aoBaixar}
            disabled={baixando || Boolean(erro)}
            aria-label={`Baixar ${nomeArquivo}`}
            title={`Baixar ${nomeArquivo}`}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded text-xs font-medium text-[#e8eaed] hover:bg-white/10 active:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
          >
            {baixando ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden md:inline">Baixar</span>
          </button>

          <button
            type="button"
            onClick={imprimirDocumento}
            disabled={controlesDesabilitados || imprimindo}
            aria-label="Imprimir documento"
            title="Imprimir documento"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded text-xs font-medium text-[#e8eaed] hover:bg-white/10 active:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
          >
            {imprimindo ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Printer className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden md:inline">Imprimir</span>
          </button>

          <button
            type="button"
            onClick={alternarTelaCheia}
            aria-pressed={telaCheia}
            aria-label={telaCheia ? 'Sair da tela cheia' : 'Tela cheia'}
            title={telaCheia ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              telaCheia
                ? 'bg-[#8ab4f8]/25 text-[#8ab4f8] border border-[#8ab4f8]/40 hover:bg-[#8ab4f8]/35'
                : 'text-[#e8eaed] hover:bg-white/10 active:bg-white/15 border border-transparent'
            }`}
          >
            {telaCheia ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">
              {telaCheia ? 'Reduzir' : 'Tela cheia'}
            </span>
          </button>
        </div>
      </div>

      {/* Área central escura com páginas brancas centralizadas e rolagem vertical */}
      <div
        ref={scrollAreaRef}
        onScroll={aoRolar}
        className={`relative bg-[#525659] overflow-auto px-3 sm:px-6 py-4 sm:py-6 ${
          telaCheia ? 'flex-1 min-h-0' : 'h-[74vh] min-h-[460px]'
        }`}
      >
        {erro ? (
          <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center gap-3 px-4 text-[#f1f3f4]">
            <AlertCircle className="w-10 h-10 text-[#f28b82]" aria-hidden="true" />
            <p className="text-base font-semibold">Não foi possível exibir este PDF</p>
            <p className="text-sm text-[#dadce0] max-w-md">{erro}</p>
          </div>
        ) : (
          <Document
            file={arquivoMemo}
            options={OPCOES_DOCUMENTO}
            suspense={false}
            onLoadSuccess={aoCarregarDocumento}
            onLoadError={aoErroDocumento}
            loading={LOADING_DOCUMENTO}
            noData={NO_DATA_DOCUMENTO}
            className="flex flex-col items-center gap-4 sm:gap-5 w-full"
          >
            {paginasArray.map((numPagina) => (
              <PdfPageItem
                key={`pdf-page-${numPagina}`}
                pageNumber={numPagina}
                ativa={paginasAtivas.has(numPagina)}
                larguraVisual={larguraRenderVisual}
                larguraCommitada={larguraCommitada}
                aspectRatio={aspectRatiosPorPagina.get(numPagina) ?? aspectRatioPadrao}
                rotacao={rotacao}
                dpr={dpr}
                onRegistrarRef={registrarPageRef}
                onAtualizarAspectRatio={atualizarAspectRatio}
              />
            ))}
          </Document>
        )}
      </div>
    </div>
  );
}

export const PdfViewer = React.memo(PdfViewerInner);
