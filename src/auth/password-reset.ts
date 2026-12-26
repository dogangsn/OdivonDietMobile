import { API_BASE_URL } from '@/api/http';

/**
 * Asks MainAPI to e-mail the "set a new password" link; it opens OdivonDiet's own page.
 * The answer is the same whether or not the address has an account.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/identity/password/request`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), product: 'diet' }),
    });
  } catch {
    throw new Error('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
  }
  if (response.ok) return;
  if (response.status === 400) throw new Error('Geçerli bir e-posta adresi girin.');
  if (response.status === 429) throw new Error('Çok fazla deneme yapıldı. Biraz sonra tekrar deneyin.');
  throw new Error('Bağlantı istenemedi. Biraz sonra tekrar deneyin.');
}
