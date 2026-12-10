export const HOME_MOBILE_CSS = `
.edition-home .home-mobile-disclosure {
  display: contents;
}

.edition-home .home-mobile-disclosure::details-content {
  display: contents;
  content-visibility: visible;
}

.edition-home .home-mobile-disclosure[open] > summary {
  display: none;
}

@supports selector(::details-content) {
  @media (min-width: 760px) {
    .edition-home .home-mobile-disclosure > summary {
      display: none;
    }
  }
}

@media (max-width: 759px) {
  .edition-home .home-mobile-disclosure {
    display: block;
    margin: 8px 16px;
  }

  .edition-home .home-mobile-disclosure::details-content {
    display: block;
  }

  .edition-home .home-mobile-disclosure:not([open])::details-content {
    content-visibility: hidden;
  }

  .edition-home .home-mobile-disclosure > summary,
  .edition-home .home-mobile-disclosure[open] > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 48px;
    padding: 8px 14px;
    border: 1px solid var(--sp-rule);
    border-radius: 10px;
    background: var(--sp-paper);
    color: var(--sp-text);
    font: 650 14px/1.4 Manrope, Arial, sans-serif;
    cursor: pointer;
  }

  .edition-home .home-mobile-disclosure > summary::-webkit-details-marker {
    display: none;
  }

  .edition-home .home-mobile-disclosure > summary::after {
    content: '';
    flex: none;
    width: 7px;
    height: 7px;
    border-right: 1px solid currentColor;
    border-bottom: 1px solid currentColor;
    transform: rotate(45deg);
    margin: -4px 4px 0 0;
  }

  .edition-home .home-mobile-disclosure[open] > summary::after {
    transform: rotate(-135deg);
    margin-top: 4px;
  }

  .edition-home .plan > .home-mobile-disclosure {
    margin: 4px 0 10px;
  }

  .edition-home .plan > .home-mobile-disclosure > summary {
    border: 0;
    background: none;
    padding-inline: 0;
    min-height: 44px;
  }

  html .klp.edition-home #pricing {
    padding-block: 24px;
  }

  html .klp.edition-home #pricing::before {
    margin-bottom: 24px;
  }

  .edition-home #pricing .sec-h {
    margin-bottom: 24px;
  }

  .edition-home #pricing .price {
    gap: 20px;
  }

  .edition-home #pricing .plan {
    padding: 20px 16px 12px;
  }

  .edition-home #pricing .plan.pop {
    padding-top: 26px;
  }

  .edition-home #pricing .plan-film-example {
    margin-block: 10px 0;
  }
}
`
