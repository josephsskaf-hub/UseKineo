import { BuyerBatch2Lead, BuyerBatch2Details } from '@/components/seo/BuyerQuestions2111'
import { buyerBatch2 } from '@/lib/seo/buyerQuestions2111'
import CitationFilmFacts0312 from '@/components/seo/CitationFilmFacts0312'
import { PaginaClaraTopo } from '@/components/seo/PaginaClara'
import { CITATION_FORMAT_CSS } from '@/lib/growth/citationFormatHero2411'
// AQUISICAO 5 (14/08) — [KINEO-PORTAS-INTL-2026-08-14]
// Versao ES da porta de 41%: "generador de shorts gratis" — LatAm/Espanha,
// language=es atravessa signup → /generate.
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import TopicGeneratorForm from '@/app/youtube-shorts-from-topic/TopicGeneratorForm'
import { PUBLIC_EXAMPLES, posterWebpPath } from '@/lib/publicExamples'
import ExampleLiveMedia from '@/app/examples/ExampleLiveMedia'
import Footer from '@/components/Footer'
import LocalizedScriptHandoff from '@/components/LocalizedScriptHandoff'
// KINEO-PRICING-V6-2026-08-19 — preço derivado de TIER_PRICES via
// lib/marketingPrice.ts. Digitado à mão ele já sobreviveu a duas mudanças
// de tabela publicando um valor que o checkout não cobrava mais.
import { STARTER_USD_AMOUNT } from '@/lib/marketingPrice'
import { alternatesDasLinguasIndexadas } from '@/lib/seo/linguasPublicas0311'
import { freeShortsAlternates } from '@/lib/seo/freeShortsGeneratorLangs'
import { heroConversaoAtiva } from '@/lib/seo/heroConversao6Paginas0712'

const BASE = 'https://www.usekineo.com'
const CAMPAIGN = 'seo_generador_es'
const FORM_ID = 'generador'
const SCRIPT_HANDOFF_ID = 'guion-chatgpt'

export const metadata: Metadata = {
  title: 'Generador de Shorts con IA (sin aparecer) — Kineo',
  description:
    'Convierte una idea o un guion en un Short vertical con voz en español, subtítulos y escenas. Revisa el guion, la duración y los créditos antes de generar.',
  alternates: {
    canonical: `${BASE}/generador-de-shorts-gratis`,
    // KINEO-PORTAS-16-LINGUAS-2026-09-20 — hreflang das 16 portas (en/pt/es + 13 em /free-shorts-generator/<lang>).
    languages: alternatesDasLinguasIndexadas(freeShortsAlternates(BASE)),
  },
  openGraph: {
    title: 'Generador de Shorts con IA — Kineo',
    description: 'Una idea se convierte en un Short con guion, voz en español, subtítulos y MP4.',
    url: `${BASE}/generador-de-shorts-gratis`,
    type: 'website',
    images: [{ url: '/videos/example-turkmenistan.jpg', width: 360, height: 640 }],
  },
}

const FAQ = [
  ...buyerBatch2('es').faqs,
  {
    q: '¿El video sale en español?',
    a: 'Sí. Guion, narración con voz neural y subtítulos salen en español — el idioma ya viene seleccionado desde esta página.',
  },
  {
    q: '¿Es gratis de verdad? ¿Hace falta tarjeta?',
    a: 'Las cuentas nuevas elegibles en países compatibles pueden probar un video vertical de 15 segundos con marca de agua sin tarjeta. Los planes de pago liberan el MP4 limpio, desde US$ ' + STARTER_USD_AMOUNT + ' al mes como referencia. Consulta las condiciones de tu cuenta.',
  },
  {
    q: '¿Tengo que aparecer o saber editar?',
    a: 'No. Es el formato faceless: la IA escribe, narra, elige las escenas y añade los subtítulos. Escribes el tema y descargas el video listo, normalmente en 3 a 7 minutos.',
  },
]

export default function GeneradorDeShortsPage() {
  const heroV2 = heroConversaoAtiva('generador_es')
  const p: CSSProperties = { color: 'var(--kpl-body)', fontSize: '1rem', lineHeight: 1.65, margin: '0 0 12px' }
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
    <main lang="es" className="kpl kpl-citation-format-2411" style={{ minHeight: '100vh', background: 'var(--cfh-bg)', color: 'var(--kpl-text)', fontFamily: 'var(--font-inter), system-ui, -apple-system, sans-serif' }}>
      <PaginaClaraTopo />
      <style dangerouslySetInnerHTML={{ __html: CITATION_FORMAT_CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }} />
      <div style={{ maxWidth: 880, margin: '0 auto', padding: '64px 20px 88px' }}>
        <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 850, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#2997ff', border: '1px solid rgba(41,151,255,0.4)', background: 'rgba(41,151,255,0.12)', borderRadius: 999, padding: '6px 12px' }}>
          Generador de Shorts con IA
        </span>
        <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.9rem)', fontWeight: 900, lineHeight: 1.1, margin: '18px 0 0', fontFamily: 'var(--font-display), var(--font-inter), sans-serif' }}>
          Crea un Short sin aparecer
        </h1>
        <p style={{ fontSize: '1.08rem', color: 'var(--kpl-body)', lineHeight: 1.6, margin: '16px 0 0' }}>
          Escribe una idea o pega tu guion y Kineo monta un Short vertical con narración en español, escenas y subtítulos. Revísalo antes de compartirlo en YouTube Shorts, TikTok o Reels.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: heroV2 ? 14 : 12, alignItems: 'center', margin: heroV2 ? '14px 0 0' : '18px 0 0' }}>
          <Link
            href="/pricing"
            data-kineo="hero-pricing-shortcut"
            style={{
              display: 'inline-block',
              border: '1px solid var(--kpl-line, #D2D2CD)',
              color: 'var(--kpl-text, #0E1116)',
              fontWeight: 750,
              padding: '12px 20px',
              borderRadius: 980,
              textDecoration: 'none',
            }}
          >
            Ver planes y precios →
          </Link>
          {heroV2 && (
            <a href={`#${SCRIPT_HANDOFF_ID}`} style={{ color: '#2997ff', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              ¿Ya tienes guion? Pégalo aquí ↓
            </a>
          )}
        </div>

        <TopicGeneratorForm
          campaign={CAMPAIGN}
          source={CAMPAIGN}
          formId={FORM_ID}
          language="es"
          examples={[
            'La isla que nadie puede visitar',
            'El hábito que hace pobre a la gente sin darse cuenta',
            'Por qué la IA está cambiando el trabajo de todos',
          ]}
          copy={heroV2 ? {
            label: '¿Sobre qué será tu Short?',
            placeholder: 'Ej.: la isla prohibida que aparece en el mapa',
            submit: 'Crear mi Short →',
            examplesLabel: 'Ideas listas',
            note: 'Tu idea pasa directo al editor. Las cuentas nuevas elegibles en países compatibles prueban su primer Short de 15 s con marca de agua sin tarjeta.',
          } : {
            label: '¿Sobre qué será tu Short?',
            placeholder: 'Ej.: la isla prohibida que aparece en el mapa',
            submit: 'Preparar mi Short',
            examplesLabel: 'Ideas listas',
            note: 'Tu idea se conserva durante el registro. Consulta las opciones disponibles en el editor.',
          }}
        />

        {heroV2 ? (
          <>
            <section style={{ marginTop: 28 }}>
              <p style={{ margin: '0 0 4px', color: '#2997ff', fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Hecho de verdad con Kineo
              </p>
              <p style={{ ...p, marginBottom: 14 }}>Cada uno empezó con una línea de texto.</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {PUBLIC_EXAMPLES.slice(0, 3).map((ex) => (
                  <a key={ex.slug} href={`/examples/${ex.slug}`} style={{ position: 'relative', aspectRatio: '9 / 16', borderRadius: 18, overflow: 'hidden', background: '#000', border: '1px solid #2a2a2d', display: 'block' }}>
                    <ExampleLiveMedia videoPath={ex.videoPath} posterPath={posterWebpPath(ex.posterPath)} />
                    <span style={{ position: 'absolute', left: 10, bottom: 10, right: 10, zIndex: 1, fontSize: 12, fontWeight: 700, color: '#fff', textShadow: '0 1px 8px rgba(0,0,0,.7)' }}>{ex.shortTitle}</span>
                  </a>
                ))}
              </div>
            </section>
            <LocalizedScriptHandoff
              campaign="seo_chatgpt_to_shorts_es"
              formId={SCRIPT_HANDOFF_ID}
              language="es"
              eyebrow="O, si ya tienes el guion"
              heading="¿Ya tienes un guion? Pégalo aquí."
              description="Tu guion se conserva durante el registro y llega a Kineo con un objetivo de 35 segundos. El video de prueba de 15 segundos es una opción aparte para nuevas cuentas elegibles en países compatibles."
              label="Pega el guion que ya tienes"
              placeholder="Pega hasta 1.000 caracteres. Puedes conservar etiquetas como Voiceover:, Narración:, Visual:, Cámara:, escenas y códigos de tiempo."
              submit="Convertir este guion en un Short →"
              note="Con al menos dos etiquetas de voz, como Voiceover:, Narración: o Diálogo:, Kineo lee solo esos bloques; las indicaciones de producción reconocidas quedan fuera de la voz. Puede ajustar la puntuación para el ritmo, pero no cambia la secuencia de palabras."
            />
            <CitationFilmFacts0312 language="es" />
            <BuyerBatch2Lead page="es" />
          </>
        ) : (
          <>
        <LocalizedScriptHandoff
          campaign="seo_chatgpt_to_shorts_es"
          formId={SCRIPT_HANDOFF_ID}
          language="es"
          eyebrow="O, si ya tienes el guion"
          heading="¿Ya tienes un guion? Pégalo aquí."
          description="Tu guion se conserva durante el registro y llega a Kineo con un objetivo de 35 segundos. El video de prueba de 15 segundos es una opción aparte para nuevas cuentas elegibles en países compatibles."
          label="Pega el guion que ya tienes"
          placeholder="Pega hasta 1.000 caracteres. Puedes conservar etiquetas como Voiceover:, Narración:, Visual:, Cámara:, escenas y códigos de tiempo."
          submit="Convertir este guion en un Short →"
          note="Con al menos dos etiquetas de voz, como Voiceover:, Narración: o Diálogo:, Kineo lee solo esos bloques; las indicaciones de producción reconocidas quedan fuera de la voz. Puede ajustar la puntuación para el ritmo, pero no cambia la secuencia de palabras."
        />
        <CitationFilmFacts0312 language="es" />
        <BuyerBatch2Lead page="es" />

        {/* Prova viva: 3 exports reais tocando (mesmo motor da home). */}
        <section style={{ marginTop: 34 }}>
          <p style={{ margin: '0 0 4px', color: '#2997ff', fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Hecho de verdad con Kineo
          </p>
          <p style={{ ...p, marginBottom: 14 }}>Cada uno empezó con una línea de texto.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {PUBLIC_EXAMPLES.slice(0, 3).map((ex) => (
              <a key={ex.slug} href={`/examples/${ex.slug}`} style={{ position: 'relative', aspectRatio: '9 / 16', borderRadius: 18, overflow: 'hidden', background: '#000', border: '1px solid #2a2a2d', display: 'block' }}>
                <ExampleLiveMedia videoPath={ex.videoPath} posterPath={posterWebpPath(ex.posterPath)} />
                <span style={{ position: 'absolute', left: 10, bottom: 10, right: 10, zIndex: 1, fontSize: 12, fontWeight: 700, color: '#fff', textShadow: '0 1px 8px rgba(0,0,0,.7)' }}>{ex.shortTitle}</span>
              </a>
            ))}
          </div>
        </section>
          </>
        )}

        <BuyerBatch2Details page="es" />
        <section style={{ marginTop: 44 }}>
          <h2 style={{ fontSize: 'clamp(1.3rem, 3.5vw, 1.75rem)', fontWeight: 800, margin: '0 0 14px', fontFamily: 'var(--font-display), var(--font-inter), sans-serif' }}>
            Preguntas frecuentes
          </h2>
          {FAQ.map((item) => (
            <div key={item.q} style={{ background: 'var(--kpl-card)', border: '1px solid var(--kpl-line)', borderRadius: 18, padding: '16px 18px', marginBottom: 12 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 6px' }}>{item.q}</h3>
              <p style={{ ...p, margin: 0, fontSize: '0.95rem' }}>{item.a}</p>
            </div>
          ))}
        </section>
        {/* KINEO-PAGINAS-LOTE1-2026-10-12 — a irmã de terror em espanhol (horror é o nicho que mais traz gente). */}
        <p style={{ marginTop: 24, textAlign: 'center', fontSize: '0.95rem', color: '#86868b' }}>
          ¿Haces videos de miedo?{' '}
          <a href="/generador-de-videos-de-terror" style={{ color: '#2997ff', textDecoration: 'none', fontWeight: 700 }}>Generador de videos de terror con IA →</a>
        </p>
      </div>
      <Footer />
    </main>
  )
}
