import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import type { Perfil } from './api/tipos';
import { ThemeLoader } from './components/theme/ThemeLoader';
import { ThemePreviewBar } from './components/theme/ThemePreviewBar';
import { Layout } from './components/ui/Layout';
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';

import { HomePage } from './pages/HomePage';
import { HomeProfessorPage } from './pages/HomeProfessorPage';
import { LoginPage } from './pages/LoginPage';
import { TrocarSenhaPage } from './pages/TrocarSenhaPage';
import { RankingsPage } from './pages/RankingsPage';
import { LojaPage } from './pages/LojaPage';
import { TemasPage } from './pages/TemasPage';
import { MateriaisPage } from './pages/MateriaisPage';
import { MateriaisVisualizadorPage } from './pages/MateriaisVisualizadorPage';
import { CalendarioPage } from './pages/CalendarioPage';
import { PerfilPage } from './pages/PerfilPage';
import { PerfilColegaPage } from './pages/PerfilColegaPage';
import { DesempenhoPage } from './pages/DesempenhoPage';
import { SaldoPage } from './pages/SaldoPage';
import { FaltasPage } from './pages/FaltasPage';
import { MeusPedidosPage } from './pages/MeusPedidosPage';
import { CaixaPage } from './pages/CaixaPage';
import { PainelPage } from './pages/PainelPage';
import { AlunosPage } from './pages/AlunosPage';
import { AlunoFichaPage } from './pages/AlunoFichaPage';
import { LancarAulaPage } from './pages/LancarAulaPage';
import { VisitantesPage } from './pages/VisitantesPage';
import { DracmasPage } from './pages/DracmasPage';
import { JustificativasPage } from './pages/JustificativasPage';
import { PeriodosPage } from './pages/PeriodosPage';
import { PremiacaoPage } from './pages/PremiacaoPage';
import { ProdutosPage } from './pages/ProdutosPage';
import { PedidosProfessorPage } from './pages/PedidosProfessorPage';
import { BadgesPage } from './pages/BadgesPage';
import { MateriaisAdminPage } from './pages/MateriaisAdminPage';
import { EstatisticasPage } from './pages/EstatisticasPage';
import { ConfiguracoesPage } from './pages/ConfiguracoesPage';
import { AuditoriaPage } from './pages/AuditoriaPage';
import { NotFoundPage } from './pages/NotFoundPage';

function RotaProtegida({
  perfis,
  children,
}: {
  perfis?: Perfil[];
  children: React.ReactNode;
}) {
  const { usuario, carregandoSessao } = useAuth();
  const location = useLocation();

  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--color-bg)] text-[var(--color-text)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--color-primary)]" />
        <p className="text-sm font-medium text-[var(--color-text-muted)]">Carregando sessão…</p>
      </div>
    );
  }

  if (!usuario) {
    const destino = `${location.pathname}${location.search}`;
    return <Navigate to="/entrar" state={{ de: destino }} replace />;
  }

  if (usuario.deveTrocarSenha) {
    return <Navigate to="/trocar-senha" replace />;
  }

  if (perfis && !perfis.includes(usuario.perfil)) {
    return (
      <Layout>
        <NotFoundPage acessoNegado />
      </Layout>
    );
  }

  return <Layout>{children}</Layout>;
}

function RotaPublica({ children }: { children: React.ReactNode }) {
  const { usuario, carregandoSessao } = useAuth();

  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--color-bg)] text-[var(--color-text)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--color-primary)]" />
        <p className="text-sm font-medium text-[var(--color-text-muted)]">Carregando…</p>
      </div>
    );
  }

  if (usuario?.deveTrocarSenha) {
    return <Navigate to="/trocar-senha" replace />;
  }

  return <Layout>{children}</Layout>;
}

function RotaTrocarSenha() {
  const { usuario, carregandoSessao } = useAuth();

  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--color-primary)]" />
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/entrar" replace />;
  }

  return <TrocarSenhaPage />;
}

function RotaRaiz() {
  const { usuario, carregandoSessao } = useAuth();
  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--color-primary)]" />
      </div>
    );
  }
  if (!usuario) return <Navigate to="/entrar" replace />;
  if (usuario.deveTrocarSenha) return <Navigate to="/trocar-senha" replace />;
  return <Navigate to={usuario.perfil === 'PROFESSOR' ? '/painel' : '/calendario'} replace />;
}

function RotaHome({ pagina = 'aluno' }: { pagina?: 'aluno' | 'professor' }) {
  const { usuario, carregandoSessao } = useAuth();
  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--color-primary)]" />
      </div>
    );
  }
  if (usuario) {
    if (usuario.deveTrocarSenha) return <Navigate to="/trocar-senha" replace />;
    return <Navigate to={usuario.perfil === 'PROFESSOR' ? '/painel' : '/calendario'} replace />;
  }
  return pagina === 'professor' ? <HomeProfessorPage /> : <HomePage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <ThemeLoader />
            <CartProvider>
              <Routes>
                <Route path="/" element={<RotaRaiz />} />
                <Route path="/home" element={<RotaHome pagina="aluno" />} />
                <Route path="/home/professor" element={<RotaHome pagina="professor" />} />
                <Route path="/entrar" element={<LoginPage />} />
                <Route path="/trocar-senha" element={<RotaTrocarSenha />} />

                {/* Públicas (Convidado, Aluno, Professor) */}
                <Route
                  path="/ranking"
                  element={
                    <RotaPublica>
                      <RankingsPage />
                    </RotaPublica>
                  }
                />
                <Route
                  path="/loja"
                  element={
                    <RotaPublica>
                      <LojaPage />
                    </RotaPublica>
                  }
                />
                <Route
                  path="/temas"
                  element={
                    <RotaPublica>
                      <TemasPage />
                    </RotaPublica>
                  }
                />
                <Route
                  path="/materiais"
                  element={
                    <RotaPublica>
                      <MateriaisPage />
                    </RotaPublica>
                  }
                />
                <Route
                  path="/materiais/:id"
                  element={
                    <RotaPublica>
                      <MateriaisVisualizadorPage />
                    </RotaPublica>
                  }
                />
                <Route
                  path="/calendario"
                  element={
                    <RotaPublica>
                      <CalendarioPage />
                    </RotaPublica>
                  }
                />

                {/* Autenticadas (Aluno ou Professor) */}
                <Route
                  path="/perfil"
                  element={
                    <RotaProtegida>
                      <PerfilPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/perfil/:alunoId"
                  element={
                    <RotaProtegida>
                      <PerfilColegaPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/caixa"
                  element={
                    <RotaProtegida>
                      <CaixaPage />
                    </RotaProtegida>
                  }
                />

                {/* Aluno */}
                <Route
                  path="/desempenho"
                  element={
                    <RotaProtegida perfis={['ALUNO']}>
                      <DesempenhoPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/saldo"
                  element={
                    <RotaProtegida perfis={['ALUNO']}>
                      <SaldoPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/faltas"
                  element={
                    <RotaProtegida perfis={['ALUNO']}>
                      <FaltasPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/meus-pedidos"
                  element={
                    <RotaProtegida perfis={['ALUNO']}>
                      <MeusPedidosPage />
                    </RotaProtegida>
                  }
                />

                {/* Professor */}
                <Route
                  path="/painel"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <PainelPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/alunos"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <AlunosPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/alunos/:id"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <AlunoFichaPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/aulas/lancar"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <LancarAulaPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/visitantes"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <VisitantesPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/dracmas"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <DracmasPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/justificativas"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <JustificativasPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/periodos"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <PeriodosPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/premiacao"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <PremiacaoPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/produtos"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <ProdutosPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/pedidos"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <PedidosProfessorPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/badges"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <BadgesPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/materiais/gerenciar"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <MateriaisAdminPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/estatisticas"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <EstatisticasPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/configuracoes"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <ConfiguracoesPage />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/versiculos"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <Navigate to="/configuracoes?aba=versiculos" replace />
                    </RotaProtegida>
                  }
                />
                <Route
                  path="/auditoria"
                  element={
                    <RotaProtegida perfis={['PROFESSOR']}>
                      <AuditoriaPage />
                    </RotaProtegida>
                  }
                />

                <Route
                  path="*"
                  element={
                    <RotaPublica>
                      <NotFoundPage />
                    </RotaPublica>
                  }
                />
              </Routes>
              <ThemePreviewBar />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
