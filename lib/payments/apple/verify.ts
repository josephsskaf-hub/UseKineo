// KINEO-COMPRA-APPLE-2312 — confere a assinatura da Apple com a biblioteca oficial. Nada aqui decide crédito.
import { X509Certificate } from 'node:crypto'
import type {
  JWSRenewalInfoDecodedPayload,
  JWSTransactionDecodedPayload,
  ResponseBodyV2DecodedPayload,
  SignedDataVerifier,
} from '@apple/app-store-server-library'
import { APPLE_APP_ID, APPLE_BUNDLE_ID } from '@/lib/payments/apple/catalog'

export type AppleEnvironment = 'Sandbox' | 'Production'
export type AppleTransaction = JWSTransactionDecodedPayload
export type AppleRenewalInfo = JWSRenewalInfoDecodedPayload
export type AppleNotification = ResponseBodyV2DecodedPayload

/** 'invalid' = não é da Apple, não é deste app ou está malformado; 'retry' = não deu para conferir agora (rede). */
export class AppleVerifyError extends Error {
  constructor(readonly kind: 'invalid' | 'retry', message: string) {
    super(message)
    this.name = 'AppleVerifyError'
  }
}

export interface AppleVerifier {
  transaction(jws: string): Promise<AppleTransaction>
  notification(jws: string): Promise<AppleNotification>
  renewal(jws: string): Promise<AppleRenewalInfo>
}

/** Apple Root CA - G3 (https://www.apple.com/certificateauthority/), em DER. */
const RAIZ_G3 =
  'MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZp' +
  'Y2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYD' +
  'VQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYD' +
  'VQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA' +
  '/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8w' +
  'DgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK' +
  '1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA=='
export const APPLE_ROOT_G3_SHA256 =
  '63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79'

export function appleRootG3(base64: string = RAIZ_G3): Buffer {
  const der = Buffer.from(base64, 'base64')
  if (new X509Certificate(der).fingerprint256 !== APPLE_ROOT_G3_SHA256) throw new Error('Apple root certificate fingerprint mismatch')
  return der
}

/** Lê o ambiente escrito no corpo, sem confiar nele: serve só para escolher o verificador, que confere o ambiente assinado. */
export function claimedEnvironment(jws: string): AppleEnvironment | null {
  try {
    const corpo = JSON.parse(Buffer.from(jws.split('.')[1] ?? '', 'base64url').toString('utf8')) as Record<string, unknown> | null
    const partes = [corpo, ...['data', 'summary', 'appData', 'unclaimInfo'].map((k) => corpo?.[k] as Record<string, unknown> | undefined)]
    const lido = partes.map((p) => p?.environment).find((e) => typeof e === 'string')
    return lido === 'Sandbox' || lido === 'Production' ? lido : null
  } catch {
    return null
  }
}

export type VerifierOptions = { roots?: Buffer[]; onlineChecks?: boolean }

/** Verificador da biblioteca oficial, um por ambiente. As opções existem para o teste usar uma cadeia própria; o site chama sem elas. */
export function createAppleVerifier(environment: AppleEnvironment, options: VerifierOptions = {}): AppleVerifier {
  let pronto: Promise<SignedDataVerifier> | null = null
  const abrir = async () => {
    const lib = await import('@apple/app-store-server-library')
    const ambiente = environment === 'Production' ? lib.Environment.PRODUCTION : lib.Environment.SANDBOX
    return new lib.SignedDataVerifier(options.roots ?? [appleRootG3()], options.onlineChecks ?? true, ambiente, APPLE_BUNDLE_ID, APPLE_APP_ID)
  }
  const conferir = async <T>(fazer: (v: SignedDataVerifier) => Promise<T>): Promise<T> => {
    pronto ??= abrir()
    const verificador = await pronto
    try {
      return await fazer(verificador)
    } catch (error) {
      const { VerificationException, VerificationStatus } = await import('@apple/app-store-server-library')
      if (!(error instanceof VerificationException)) throw new AppleVerifyError('retry', 'unverifiable') // a biblioteca embrulha o que é inválido
      const nome = VerificationStatus[error.status] ?? 'UNKNOWN'
      throw new AppleVerifyError(error.status === VerificationStatus.RETRYABLE_VERIFICATION_FAILURE ? 'retry' : 'invalid', nome)
    }
  }
  return {
    transaction: (jws) => conferir((v) => v.verifyAndDecodeTransaction(jws)),
    notification: (jws) => conferir((v) => v.verifyAndDecodeNotification(jws)),
    renewal: (jws) => conferir((v) => v.verifyAndDecodeRenewalInfo(jws)),
  }
}

const abertos = new Map<AppleEnvironment, AppleVerifier>()
export function appleVerifierFor(environment: AppleEnvironment): AppleVerifier {
  const existente = abertos.get(environment)
  if (existente) return existente
  const novo = createAppleVerifier(environment)
  abertos.set(environment, novo)
  return novo
}
