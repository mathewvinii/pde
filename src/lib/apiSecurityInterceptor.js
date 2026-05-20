import { RateLimiter, generateCSRFToken, validateCSRFToken } from '@/lib/securityUtils';

const rateLimiter = new RateLimiter(10, 60000); // 10 requisições por minuto
let csrfToken = null;

export async function initializeSecurityInterceptor() {
  csrfToken = await generateCSRFToken();
}

export function checkRateLimit(endpoint) {
  const key = `api_${endpoint}`;
  return rateLimiter.isAllowed(key);
}

export function getSecurityHeaders() {
  return {
    'X-CSRF-Token': csrfToken,
    'X-Requested-With': 'XMLHttpRequest',
    'Content-Type': 'application/json',
  };
}

export function validateResponse(response) {
  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Muitas requisições. Tente novamente mais tarde.');
    }
    if (response.status === 401) {
      throw new Error('Sessão expirada. Faça login novamente.');
    }
    if (response.status === 403) {
      throw new Error('Acesso negado. Você não tem permissão para esta ação.');
    }
  }
  return response;
}

export async function secureAPICall(endpoint, options = {}) {
  // Verificar rate limit
  if (!checkRateLimit(endpoint)) {
    throw new Error('Limite de requisições excedido. Aguarde antes de tentar novamente.');
  }

  // Adicionar headers de segurança
  const headers = {
    ...getSecurityHeaders(),
    ...options.headers,
  };

  try {
    const response = await fetch(endpoint, {
      ...options,
      headers,
    });

    validateResponse(response);
    return await response.json();
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

export function resetRateLimit(endpoint) {
  const key = `api_${endpoint}`;
  rateLimiter.reset(key);
}