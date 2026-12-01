/**
 * Cloudflare Worker: serves static site from ./public and handles /api/verify.
 *
 * How to add a new customer:
 *   Add a line to LICENSES below:
 *     'THEIR-PURCHASE-CODE': 'theirdomain.com',
 *   Use '*' instead of a domain to allow any domain for that code.
 */
const LICENSES = {
  'WADESK-LOCAL-TEST': '*',
  // 'CODE-1111-2222-3333': 'example.com',
};

const LOCAL_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '0.0.0.0',
  'host.docker.internal',
]);

function normalizeHost(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let host = raw.trim().toLowerCase();
  host = host.replace(/^https?:\/\//, '');
  host = host.split('/')[0].split(':')[0];
  return host.replace(/^www\./, '');
}

function isLocalHost(host) {
  if (!host) return false;
  if (LOCAL_HOSTS.has(host)) return true;
  return (
    host.endsWith('.local') ||
    host.endsWith('.localhost') ||
    host.endsWith('.test')
  );
}

function findLicense(code) {
  const target = code.trim().toLowerCase();
  for (const [key, allowed] of Object.entries(LICENSES)) {
    if (key.trim().toLowerCase() === target) {
      return allowed;
    }
  }
  return null;
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function handleVerify(request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  let code = '';
  let domain = '';

  if (request.method === 'POST') {
    try {
      const body = await request.json();
      code = String(body?.code ?? '');
      domain = String(body?.domain ?? '');
    } catch {
      return jsonResponse({ ok: false, message: 'Invalid JSON request.' }, 400);
    }
  } else if (request.method === 'GET') {
    const url = new URL(request.url);
    code = url.searchParams.get('code') ?? '';
    domain = url.searchParams.get('domain') ?? '';
  } else {
    return jsonResponse({ ok: false, message: 'Method not allowed.' }, 405);
  }

  code = code.trim();
  if (!code) {
    return jsonResponse({ ok: false, message: 'Please enter a purchase code.' }, 422);
  }

  const allowed = findLicense(code);
  if (allowed === null) {
    return jsonResponse({ ok: false, message: 'Invalid purchase code.' }, 422);
  }

  const host = normalizeHost(domain);

  // On localhost / Docker, any valid purchase code passes without domain lock.
  if (isLocalHost(host) || allowed === '*') {
    return jsonResponse({ ok: true, message: 'Purchase verified.' }, 200);
  }

  const allowedList = (Array.isArray(allowed) ? allowed : String(allowed).split(','))
    .map(normalizeHost)
    .filter(Boolean);

  if (!host || !allowedList.includes(host)) {
    return jsonResponse(
      { ok: false, message: 'This purchase code is not authorized for this domain.' },
      422
    );
  }

  return jsonResponse({ ok: true, message: 'Purchase verified.' }, 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/verify' || url.pathname === '/api/verify/') {
      return handleVerify(request);
    }
    return env.ASSETS.fetch(request);
  },
};
