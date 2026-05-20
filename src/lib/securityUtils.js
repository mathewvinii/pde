/**
 * Utilitários de segurança
 */

// Sanitizar entrada para prevenir XSS
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  const div = document.createElement('div');
  div.textContent = input;
  return div.innerHTML;
}

// Validar email
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validar telefone
export function isValidPhone(phone) {
  const phoneRegex = /^[\d\s\-\(\)\+]+$/;
  return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

// Validar CPF
export function isValidCPF(cpf) {
  cpf = cpf.replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  
  let sum = 0;
  let remainder;
  
  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (11 - i);
  }
  
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.substring(9, 10))) return false;
  
  sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (12 - i);
  }
  
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cpf.substring(10, 11))) return false;
  
  return true;
}

// Gerar hash simples (não para produção)
export async function generateHash(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Rate limiting
export class RateLimiter {
  constructor(maxAttempts = 5, windowMs = 60000) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
    this.attempts = new Map();
  }

  isAllowed(key) {
    const now = Date.now();
    const userAttempts = this.attempts.get(key) || [];
    
    const recentAttempts = userAttempts.filter(time => now - time < this.windowMs);
    
    if (recentAttempts.length >= this.maxAttempts) {
      return false;
    }
    
    recentAttempts.push(now);
    this.attempts.set(key, recentAttempts);
    
    return true;
  }

  reset(key) {
    this.attempts.delete(key);
  }
}

// Criptografia básica para storage local
export const SecureStorage = {
  set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      const encoded = btoa(serialized); // Base64 encoding
      localStorage.setItem(`secure_${key}`, encoded);
    } catch (e) {
      console.error('Erro ao salvar dados seguramente:', e);
    }
  },

  get(key) {
    try {
      const encoded = localStorage.getItem(`secure_${key}`);
      if (!encoded) return null;
      const serialized = atob(encoded);
      return JSON.parse(serialized);
    } catch (e) {
      console.error('Erro ao recuperar dados seguramente:', e);
      return null;
    }
  },

  remove(key) {
    localStorage.removeItem(`secure_${key}`);
  },

  clear() {
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('secure_')) {
        localStorage.removeItem(key);
      }
    });
  }
};

// Validador de requisição CSRF
export function validateCSRFToken(token) {
  const stored = SecureStorage.get('csrf_token');
  return stored && stored === token;
}

// Gerar token CSRF
export async function generateCSRFToken() {
  const random = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(random).map(b => b.toString(16).padStart(2, '0')).join('');
  SecureStorage.set('csrf_token', token);
  return token;
}