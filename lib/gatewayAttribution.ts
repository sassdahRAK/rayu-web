export type RayuClientProduct = 'api' | 'cli' | 'rayucode' | 'studio' | 'unknown'
export type RayuAuthMethod = 'api_key' | 'rayu_auth' | 'unknown'
export type GatewayRouteMode = 'hosted' | 'byo'

const PRODUCT_LABELS: Record<RayuClientProduct, string> = {
  api: 'Rayu API',
  cli: 'Rayu CLI',
  rayucode: 'Rayucode',
  studio: 'Rayu Studio',
  unknown: 'Unknown',
}

const AUTH_LABELS: Record<RayuAuthMethod, string> = {
  api_key: 'API key',
  rayu_auth: 'Rayu Auth',
  unknown: 'Unknown auth',
}

export function productLabel(product: string): string {
  return PRODUCT_LABELS[product as RayuClientProduct] ?? product
}

export function authMethodLabel(method: string): string {
  return AUTH_LABELS[method as RayuAuthMethod] ?? method
}
