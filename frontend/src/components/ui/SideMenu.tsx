import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart2,
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  Coins,
  FileCheck,
  History,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingBag,
  Sliders,
  Store,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { apiListarJustificativas, apiListarPedidos } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from './BrandLogo';

interface SideMenuProps {
  abertoMobile: boolean;
  onFecharMobile: () => void;
}

interface ItemMenu {
  para: string;
  rotulo: string;
  icone: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface SecaoMenu {
  titulo?: string;
  itens: ItemMenu[];
}

export function SideMenu({ abertoMobile, onFecharMobile }: SideMenuProps) {
  const { usuario } = useAuth();
  const location = useLocation();
  const [justPendentes, setJustPendentes] = useState(0);
  const [pedidosPendentes, setPedidosPendentes] = useState(0);

  const ehProfessor = usuario?.perfil === 'PROFESSOR';

  useEffect(() => {
    if (!ehProfessor) return;
    let ativo = true;
    (async () => {
      const [justRes, pedRes] = await Promise.allSettled([
        apiListarJustificativas({ status: 'PENDENTE', size: 1 }),
        apiListarPedidos({ status: 'FEITO', size: 1 }),
      ]);
      if (!ativo) return;
      if (justRes.status === 'fulfilled') setJustPendentes(justRes.value.totalElements ?? 0);
      if (pedRes.status === 'fulfilled') setPedidosPendentes(pedRes.value.totalElements ?? 0);
    })();
    return () => {
      ativo = false;
    };
  }, [ehProfessor, location.pathname]);

  useEffect(() => {
    onFecharMobile();
  }, [location.pathname, onFecharMobile]);

  useEffect(() => {
    if (!abertoMobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFecharMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abertoMobile, onFecharMobile]);

  if (!ehProfessor) return null;

  const secoes: SecaoMenu[] = [
    {
      itens: [{ para: '/painel', rotulo: 'Painel', icone: LayoutDashboard }],
    },
    {
      titulo: 'Aula',
      itens: [
        { para: '/calendario', rotulo: 'Calendário', icone: Calendar },
        { para: '/aulas/lancar', rotulo: 'Lançar aula', icone: CheckSquare },
        { para: '/visitantes', rotulo: 'Visitantes', icone: UserCheck },
      ],
    },
    {
      titulo: 'Alunos',
      itens: [
        { para: '/alunos', rotulo: 'Lista e cadastro', icone: Users },
        { para: '/dracmas', rotulo: 'Dracmas', icone: Coins },
        {
          para: '/justificativas',
          rotulo: 'Justificativas',
          icone: FileCheck,
          badge: justPendentes,
        },
      ],
    },
    {
      titulo: 'Trimestre',
      itens: [
        { para: '/periodos', rotulo: 'Períodos', icone: Calendar },
        { para: '/premiacao', rotulo: 'Premiação', icone: Trophy },
        { para: '/estatisticas', rotulo: 'Estatísticas da turma', icone: BarChart2 },
      ],
    },
    {
      titulo: 'Loja',
      itens: [
        { para: '/produtos', rotulo: 'Produtos e fundos', icone: Package },
        {
          para: '/pedidos',
          rotulo: 'Pedidos',
          icone: ShoppingBag,
          badge: pedidosPendentes,
        },
      ],
    },
    {
      titulo: 'Conteúdo',
      itens: [
        { para: '/badges', rotulo: 'Badges', icone: Award },
        { para: '/materiais/gerenciar', rotulo: 'Materiais (gestão)', icone: BookOpen },
        { para: '/configuracoes', rotulo: 'Configurações', icone: Sliders },
      ],
    },
    {
      titulo: 'Comunicação & Visão Geral',
      itens: [
        { para: '/caixa', rotulo: 'Caixa de entrada', icone: Bell },
        { para: '/auditoria', rotulo: 'Auditoria', icone: History },
        { para: '/ranking', rotulo: 'Rankings', icone: Trophy },
        { para: '/loja', rotulo: 'Loja (catálogo)', icone: Store },
        { para: '/perfil', rotulo: 'Meu perfil', icone: Settings },
      ],
    },
  ];

  const conteudo = (
    <div className="ebd-header flex flex-col h-full bg-[var(--color-surface)] border-r border-[var(--color-border)]">
      <div className="ebd-header-beam h-1 w-full gradient-brand shrink-0" aria-hidden="true" />
      <div className="px-4 h-16 flex items-center justify-between border-b border-[var(--color-border)] shrink-0">
        <BrandLogo size="sm" />
        <button
          type="button"
          onClick={onFecharMobile}
          aria-label="Fechar menu"
          className="lg:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Menu do professor" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {secoes.map((sec, idx) => (
          <div key={sec.titulo ?? idx}>
            {sec.titulo && (
              <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                {sec.titulo}
              </p>
            )}
            <ul className="space-y-1">
              {sec.itens.map((item) => {
                const Icone = item.icone;
                return (
                  <li key={item.para}>
                    <NavLink
                      to={item.para}
                      className={({ isActive }) =>
                        `min-h-[44px] px-3 rounded-[var(--radius-md)] flex items-center justify-between gap-2 text-sm font-semibold transition-all ${
                          isActive
                            ? 'ebd-nav-active bg-[var(--badge-primary-bg)] text-[var(--badge-primary-text)]'
                            : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icone className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.rotulo}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="min-w-[22px] h-5 px-1.5 rounded-full bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)] text-xs font-bold flex items-center justify-center tabular-nums">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      {/* Sidebar fixa no Desktop (>= 1024px) - não acompanha scroll da página */}
      <aside className="hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:z-30">
        {conteudo}
      </aside>

      {/* Gaveta mobile/tablet */}
      {abertoMobile && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            onClick={onFecharMobile}
            aria-hidden="true"
            className="fixed inset-0 bg-[#16191D]/60"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-[var(--shadow-lg)]">
            {conteudo}
          </aside>
        </div>
      )}
    </>
  );
}
