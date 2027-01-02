import React, { useEffect } from 'react';
import { AccessOptions } from '../components/home/sections/AccessOptions';
import { FAQ } from '../components/home/sections/FAQ';
import { HomeFooter } from '../components/home/sections/HomeFooter';
import { HomeHeader } from '../components/home/sections/HomeHeader';
import { HomeHero } from '../components/home/sections/HomeHero';
import { HowItWorks } from '../components/home/sections/HowItWorks';
import { RewardsStore } from '../components/home/sections/RewardsStore';
import { StudentFeatures } from '../components/home/sections/StudentFeatures';

export function HomePage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex flex-col">
      <a
        href="#conteudo-home"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--radius-md)] focus:bg-[var(--color-secondary)] focus:text-[var(--color-on-secondary)] focus:text-sm focus:font-semibold"
      >
        Pular para o conteúdo
      </a>

      <HomeHeader modo="aluno" />

      <main id="conteudo-home" className="flex-1">
        <HomeHero modo="aluno" />
        <AccessOptions modo="aluno" />
        <StudentFeatures />
        <HowItWorks modo="aluno" />
        <RewardsStore modo="aluno" />
        <FAQ modo="aluno" />
      </main>

      <HomeFooter modo="aluno" />
    </div>
  );
}
