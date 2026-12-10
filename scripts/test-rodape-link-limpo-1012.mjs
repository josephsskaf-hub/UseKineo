import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { loader, React, renderToStaticMarkup, read } = require('../docs/studio-na-moldura-1011/runtime.cjs')
const component = 'components/CostCalculatorLink.tsx'
const cleanHref = '/cheapest-ai-shorts-maker#short-cost-calculator-title'
const routes = ['/', '/pricing', '/free-ai-shorts/cartoon']

function verify(overrides = {}) {
  for (const pathname of routes) {
    const events = []
    const load = loader({
      'next/navigation': { usePathname: () => pathname },
      '@/components/ConsentManager': { PrivacyChoicesLink: () => null },
      '@/components/LiveStatsBadge': { __esModule: true, default: () => null },
      '@/components/InterfaceLanguage': {
        UiLabel: ({ children }) => children,
        InterfaceLanguageSelect: () => null,
        useInterfaceLanguage: () => 'en',
      },
      '@/lib/analytics': { trackEvent: (name, metadata) => { events.push({ name, metadata }); return Promise.resolve(true) } },
    }, overrides)
    const Footer = load('components/Footer.tsx').default
    const html = renderToStaticMarkup(React.createElement(Footer))
    assert.doesNotMatch(html, /internal_source=/, 'SSR footer must not create query variants')
    assert.ok(html.includes('href="' + cleanHref + '"'), 'the footer still links to the calculator heading')
    assert.deepEqual(events, [], 'SSR does not track clicks')
    const Link = load(component).default
    const link = Link({ placement: 'global_footer', children: 'Calculator' })
    assert.equal(link.props.href, cleanHref)
    link.props.onClick()
    assert.deepEqual(events, [{
      name: 'cost_calculator_internal_clicked',
      metadata: {
        from_path: pathname,
        placement: 'global_footer',
        destination: '/cheapest-ai-shorts-maker',
        intent_campaign: 'push77_short_cost_calculator',
      },
    }], 'the click retains the exact source page')
  }
}

verify()
const source = read(component)
const rollback = source.replace(`'${cleanHref}'`, '`/cheapest-ai-shorts-maker?internal_source=${encodeURIComponent(pathname)}#short-cost-calculator-title`')
assert.notEqual(rollback, source, 'legacy query mutant must edit the actual anchor')
assert.throws(() => verify({ [component]: rollback }), /SSR footer must not create query variants/)
console.log('PASS footer SSR on three routes, canonical href, source retained on click, legacy query mutant killed')
