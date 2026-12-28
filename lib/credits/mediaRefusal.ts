// Only a confirmed shortage can open a purchase prompt. Null alone is inconclusive.
export function mediaRefusal(error: { message?: string; code?: string } | null) {
  const shortage = /^(?:insufficient|not enough)[ _](?:video[ _])?(?:credits|balance)\.?$/i
  return shortage.test(error?.message?.trim() ?? '') || shortage.test(error?.code ?? '')
    ? { status: 402, body: { error: 'Not enough credits.', code: 'credits' } }
    : { status: 503, body: { error: 'That did not work. Please try again.', code: 'debit_failed' } }
}
