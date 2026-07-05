// ============================================================
//  PURINCASH — módulo de pagamento PIX
// ============================================================

const cfg = require("./config");
const PC  = cfg.PURINCASH;

const BASE = PC.baseUrl;
const KEY  = () => PC.apiKey; // leitura tardia para garantir .env carregado

// Cria uma cobrança PIX avulsa
async function criarCobranca({ valueCents, description, externalId }) {
  const res = await fetch(`${BASE}/v1/charges`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${KEY()}`,
      "Content-Type":  "application/json",
    },
    body: JSON.stringify({
      valueCents,
      description: description || "Pagamento Select Store",
      customer: {
        externalId: externalId || undefined,
      },
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Erro ${res.status} ao criar cobrança`);
  }

  return data; // { paymentId, status, amountCents, pix: { brCode, qrCodeImage }, expiresAt }
}

// Consulta o status de uma cobrança
async function consultarCobranca(paymentId) {
  const res = await fetch(`${BASE}/v1/charges/${paymentId}`, {
    headers: { "Authorization": `Bearer ${KEY()}` },
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Erro ${res.status} ao consultar cobrança`);
  }

  return data; // { paymentId, status, amountCents, paidAt, ... }
}

// Aguarda o pagamento com polling
// Resolve com { paid: true } ou { paid: false, reason: 'timeout'|'expired' }
async function aguardarPagamento(paymentId, { onTick } = {}) {
  const intervalMs = (PC.checkIntervalSeconds || 5) * 1000;
  const timeoutMs  = (PC.timeoutMinutes || 10) * 60 * 1000;
  const deadline   = Date.now() + timeoutMs;

  return new Promise((resolve) => {
    const timer = setInterval(async () => {
      try {
        const data = await consultarCobranca(paymentId);

        if (data.status === "paid") {
          clearInterval(timer);
          resolve({ paid: true, data });
          return;
        }

        if (data.status === "expired" || data.status === "cancelled") {
          clearInterval(timer);
          resolve({ paid: false, reason: data.status });
          return;
        }

        if (Date.now() >= deadline) {
          clearInterval(timer);
          resolve({ paid: false, reason: "timeout" });
          return;
        }

        if (typeof onTick === "function") onTick(data);
      } catch (err) {
        // erro pontual de rede — continua tentando
        console.error("[PurinCash] Erro ao checar cobrança:", err.message);
      }
    }, intervalMs);
  });
}

module.exports = { criarCobranca, consultarCobranca, aguardarPagamento };
