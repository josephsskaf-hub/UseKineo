import { BuyerBatch2Lead, BuyerBatch2Details } from '@/components/seo/BuyerQuestions2111'
import { buyerBatch2 } from '@/lib/seo/buyerQuestions2111'
import { FREE_FILM_ENGINE_NAME } from '@/lib/freeFilmEngine' // KINEO-LLMS-K4-2910
// AQUISICAO 5 (14/08) — [KINEO-PORTAS-INTL-2026-08-14]
// A porta que converte 41% em ingles, agora em PT-BR: "gerador de shorts
// gratis" e busca real no Brasil e o produto JA gera video em portugues
// (language=pt atravessa signup → /generate). Mesmo TopicGeneratorForm, mesma
// prova viva, mesmo exit-intent — so o idioma e o alvo de busca mudam.
import { BuyerLead2011, BuyerDecision2011 } from '@/components/seo/BuyerDecision2011'
import { BUYER_2011 } from '@/lib/seo/buyerAnswers2011'
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
import { PaginaClaraCards, PaginaClaraTopo, PaginaClaraVitrine } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo, os 4 cards e a vitrine atual da home (no lugar dos 3 exemplos velhos)
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO, VITRINE_LINHA_PT } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110
import ExitIntentOffer from '@/components/ExitIntentOffer'
import Footer from '@/components/Footer'
import { CitationDirectAnswer, CitationDetails } from '@/components/seo/TrafficCitation2310'
import ChatgptCitaAnswer0712 from '@/components/seo/ChatgptCitaAnswer0712'
import LocalizedScriptHandoff from '@/components/LocalizedScriptHandoff'
// KINEO-PRICING-V6-2026-08-19 — preço derivado de TIER_PRICES via
// lib/marketingPrice.ts. Digitado à mão ele já sobreviveu a duas mudanças
// de tabela publicando um valor que o checkout não cobrava mais.
import { STARTER_USD_AMOUNT } from '@/lib/marketingPrice'
import { alternatesDasLinguasIndexadas } from '@/lib/seo/linguasPublicas0311'
import { freeShortsAlternates } from '@/lib/seo/freeShortsGeneratorLangs'
// KINEO-PAGINAS-QUE-VENDEM-2026-10-12 — compra direta do Creator na primeira dobra (versão em português) e a verdade de hoje
// sobre o grátis: 1 filme de 15 s no Seedance 1.5, com marca d'água, sem cartão (o "vídeo Fast" saiu da entrada em 29/09).
import BuyCreatorCta from '@/components/BuyCreatorCta'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { heroConversaoAtiva, IDEA_FIRST_CSS } from '@/lib/seo/heroConversao6Paginas0712'

const FILME_GRATIS = `1 filme grátis de ${TRIAL_FREE_FILM_SECONDS} s no ${FREE_FILM_ENGINE_NAME}, com marca d’água, sem cartão` // KINEO-LLMS-K4-2910

const BASE = 'https://www.usekineo.com'
const CAMPAIGN = 'seo_gerador_pt'
const FORM_ID = 'gerador'
const SCRIPT_HANDOFF_ID = 'roteiro-chatgpt'

export const metadata: Metadata = {
  title: 'Gerador de Shorts com IA Grátis (sem aparecer) — Kineo',
  description:
    `Crie um Short com voz e legendas. Contas novas elegíveis nos países atendidos testam um filme de ${TRIAL_FREE_FILM_SECONDS} s com marca d’água, sem cartão.`,
  alternates: {
    canonical: `${BASE}/gerador-de-shorts-gratis`,
    // KINEO-PORTAS-16-LINGUAS-2026-09-20 — hreflang das 16 portas (en/pt/es + 13 em /free-shorts-generator/<lang>).
    languages: alternatesDasLinguasIndexadas(freeShortsAlternates(BASE)),
  },
  openGraph: {
    title: 'Gerador de Shorts com IA Grátis — Kineo',
    description: `Contas novas elegíveis nos países atendidos podem testar um filme de ${TRIAL_FREE_FILM_SECONDS} s com marca d’água, sem cartão.`,
    url: `${BASE}/gerador-de-shorts-gratis`,
    type: 'website',
    images: [{ url: '/videos/example-turkmenistan.jpg', width: 360, height: 640 }],
  },
}

const FAQ = [
  ...buyerBatch2('pt').faqs,
  { q: BUYER_2011.portuguese.q, a: BUYER_2011.portuguese.answer },
  {
    q: 'O vídeo sai em português?',
    a: 'Sim. Roteiro, narração com voz neural e legendas saem em português do Brasil — é só escolher o idioma, que já vai selecionado a partir desta página.',
  },
  {
    q: 'É grátis mesmo? Precisa de cartão?',
    a: 'Contas novas elegíveis nos países atendidos ganham ' + FILME_GRATIS + ' — você assiste, baixa e posta. Planos pagos liberam o MP4 limpo, a partir de US$ ' + STARTER_USD_AMOUNT + ' por mês como preço de referência em USD. Para clientes no Brasil, a cobrança normalmente é em reais; confira o valor no checkout.',
  },
  {
    q: 'Preciso aparecer ou saber editar?',
    a: 'Não. É o formato faceless: a IA escreve, narra, escolhe as cenas e adiciona as legendas. Você digita o tema e baixa o vídeo pronto, com tempo de geração variável conforme o filme e a fila.',
  },
]

export default function GeradorDeShortsPage() {
  const heroV2 = heroConversaoAtiva('gerador_pt')
  const p: CSSProperties = { color: '#5A5F67', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 12px' }
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  return (
    <main lang="pt-BR" data-idea-first={heroV2 ? "gerador" : undefined} className={PAGINA_CLARA_CLASSE} style={{ minHeight: '100vh', background: PAGINA_CLARA_FUNDO, color: '#0E1116', fontFamily: 'var(--font-inter), system-ui, -apple-system, sans-serif' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      {heroV2 && <style dangerouslySetInnerHTML={{ __html: IDEA_FIRST_CSS }} />}
      <PaginaClaraTopo />{/* KINEO-PAGINAS-IA-CLARAS-2110 */}
      <div style={{ maxWidth: 880, margin: '0 auto', padding: heroV2 ? '18px 20px 88px' : '64px 20px 88px' }}>
        <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 750, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#0A5CFF', border: '1px solid rgba(10,92,255,0.35)', background: '#E8EFFF', borderRadius: 999, padding: '6px 12px' }}>
          Gerador de Shorts com IA
        </span>
        <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.9rem)', fontWeight: 650, lineHeight: 1.1, margin: '18px 0 0', fontFamily: 'var(--font-display), var(--font-inter), sans-serif' }}>
          {heroV2 ? 'Crie um Short vertical narrado sem aparecer' : 'Crie um Short sem aparecer — grátis'}
        </h1>
        <ChatgptCitaAnswer0712 path="/gerador-de-shorts-gratis" />
        {!heroV2 && (
          <>
        <BuyerBatch2Lead page="pt" />
        <BuyerLead2011 kind="portuguese" />
        <CitationDirectAnswer page="portuguese" />
        <BuyerDecision2011 kind="portuguese" />
        <PaginaClaraCards />{/* KINEO-PAGINAS-IA-CLARAS-2110 — os 4 cards da home logo abaixo do título e da 1ª frase (a resposta citável continua sendo o 1º parágrafo depois do H1) */}

        <BuyCreatorCta
          page="gerador_pt"
          lang="pt"
          align="left"
          secondary={
            <a href={`#${FORM_ID}`} style={{ display: 'inline-block', border: '1px solid #D2D2CD', color: '#0E1116', fontWeight: 800, padding: '14px 22px', borderRadius: 980, textDecoration: 'none' }}>
              Criar meu Short grátis ↓
            </a>
          }
        />
          </>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: heroV2 ? 14 : 12, alignItems: 'center', margin: '14px 0 0' }}>
          <Link
            href="/pricing"
            data-kineo="hero-pricing-shortcut"
            style={{
              display: 'inline-block',
              border: '1px solid #D2D2CD',
              color: '#0E1116',
              fontWeight: 750,
              padding: '12px 20px',
              borderRadius: 980,
              textDecoration: 'none',
            }}
          >
            Ver planos e preços →
          </Link>
          {heroV2 && (
            <a href={`#${SCRIPT_HANDOFF_ID}`} style={{ color: '#0A5CFF', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              Já tem roteiro? Cole aqui ↓
            </a>
          )}
        </div>

        <TopicGeneratorForm
          campaign={CAMPAIGN}
          source={CAMPAIGN}
          formId={FORM_ID}
          language="pt"
          examples={[
            'A ilha que ninguém pode visitar',
            'O hábito que deixa as pessoas pobres sem perceber',
            'Por que a IA está mudando o trabalho de todo mundo',
          ]}
          copy={heroV2 ? {
            label: 'Sobre o que será o seu Short?',
            placeholder: 'Ex.: a ilha proibida que aparece no mapa',
            submit: 'Criar meu Short →',
            examplesLabel: 'Ideias prontas',
            note: 'Sua ideia vai direto para o editor. Contas novas elegíveis em países compatíveis testam o primeiro filme de 15 s com marca d’água sem cartão.',
          } : {
            label: 'Sobre o que vai ser o seu Short grátis?',
            placeholder: 'Ex.: a ilha proibida que aparece no mapa',
            submit: 'Criar meu Short grátis',
            examplesLabel: 'Ideias prontas',
            note: `Sua ideia atravessa o cadastro e vira o seu ${FILME_GRATIS}.`,
          }}
        />

        {heroV2 && (
          <p data-kineo="hero-v2-lead" style={{ ...p, fontSize: '1.06rem', margin: '14px 0 0', maxWidth: 720 }}>
            Escreva uma ideia ou cole seu roteiro e o Kineo gera cenas 9:16, voz em português, legendas sincronizadas e música opcional em um MP4 pronto para postar.
          </p>
        )}
        {heroV2 ? (
          <>
            <PaginaClaraVitrine titulo="Feito com Kineo (usekineo.com)" linha={VITRINE_LINHA_PT} align="left" />
            <BuyerBatch2Lead page="pt" />
            <BuyerLead2011 kind="portuguese" />
            <CitationDirectAnswer page="portuguese" />
            <BuyerDecision2011 kind="portuguese" />
            <PaginaClaraCards />
            <BuyCreatorCta
              page="gerador_pt"
              lang="pt"
              align="left"
              secondary={
                <a href={`#${FORM_ID}`} style={{ display: 'inline-block', border: '1px solid #D2D2CD', color: '#0E1116', fontWeight: 800, padding: '14px 22px', borderRadius: 980, textDecoration: 'none' }}>
                  Criar meu Short ↑
                </a>
              }
            />
            <LocalizedScriptHandoff
              campaign="seo_chatgpt_to_shorts_pt"
              formId={SCRIPT_HANDOFF_ID}
              language="pt"
              eyebrow="Ou, se você já tem o roteiro"
              heading="Já tem um roteiro? Cole aqui."
              description={`Seu roteiro segue pelo cadastro e chega ao Kineo com alvo de 35 segundos. Em países compatíveis, o teste de conta nova é ${FILME_GRATIS}; o filme de 35 s sai com um plano. Você não precisa colar de novo.`}
              label="Cole o roteiro que você já tem"
              placeholder="Cole até 1.000 caracteres. Pode manter rótulos como Voiceover:, Narração:, Visual:, Câmera:, cenas e marcações de tempo."
              submit="Transformar este roteiro em Short →"
              note="Com pelo menos dois rótulos de fala, como Voiceover:, Narração: ou Fala:, o Kineo lê somente esses blocos; direções de produção reconhecidas ficam fora da voz. A pontuação pode mudar para ajustar o ritmo, mas a sequência das palavras não."
            />
          </>
        ) : (
          <>
        <LocalizedScriptHandoff
          campaign="seo_chatgpt_to_shorts_pt"
          formId={SCRIPT_HANDOFF_ID}
          language="pt"
          eyebrow="Ou, se você já tem o roteiro"
          heading="Já tem um roteiro? Cole aqui."
          description={`Seu roteiro segue pelo cadastro e chega ao Kineo com alvo de 35 segundos. Numa conta nova, o grátis é ${FILME_GRATIS}; o filme de 35 s sai com um plano. Você não precisa colar de novo.`}
          label="Cole o roteiro que você já tem"
          placeholder="Cole até 1.000 caracteres. Pode manter rótulos como Voiceover:, Narração:, Visual:, Câmera:, cenas e marcações de tempo."
          submit="Transformar este roteiro em Short →"
          note="Com pelo menos dois rótulos de fala, como Voiceover:, Narração: ou Fala:, o Kineo lê somente esses blocos; direções de produção reconhecidas ficam fora da voz. A pontuação pode mudar para ajustar o ritmo, mas a sequência das palavras não."
        />

        {/* KINEO-PAGINAS-IA-CLARAS-2110 — os 3 exemplos velhos saíram; entra a vitrine atual (a mesma da /claude-connector). */}
        <PaginaClaraVitrine titulo="Feito com Kineo (usekineo.com)" linha={VITRINE_LINHA_PT} align="left" />
          </>
        )}
        <BuyerBatch2Details page="pt" />
        <CitationDetails page="portuguese" />

        <section style={{ marginTop: 44 }}>
          <h2 style={{ fontSize: 'clamp(1.3rem, 3.5vw, 1.75rem)', fontWeight: 650, margin: '0 0 14px', fontFamily: 'var(--font-display), var(--font-inter), sans-serif' }}>
            Perguntas frequentes
          </h2>
          {FAQ.map((item) => (
            <div key={item.q} style={{ background: '#FFFFFF', border: '1px solid #E4E4E0', borderRadius: 18, padding: '16px 18px', marginBottom: 12 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 6px' }}>{item.q}</h3>
              <p style={{ ...p, margin: 0, fontSize: '0.95rem' }}>{item.a}</p>
            </div>
          ))}
        </section>
      </div>
      <ExitIntentOffer variant="free" />
      <Footer />
    </main>
  )
}
