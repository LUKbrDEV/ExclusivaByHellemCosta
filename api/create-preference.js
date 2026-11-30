// api/create-preference.js
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado na Vercel' });
  }

  try {
    const { items, customer, shipping } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }

    const origin =
      req.headers.origin ||
      (req.headers.host ? `https://${req.headers.host}` : '');

    const mpItems = items.map((item, idx) => ({
      id: String(item.productId || item.id || `item-${idx + 1}`),
      title: `${item.name} (Tam. ${item.size})`,
      description: `${item.brand || 'Exclusiva'} — ${item.inStock ? 'Pronta entrega' : 'Por pedido'}`,
      quantity: Math.max(1, Number(item.qty) || 1),
      currency_id: 'BRL',
      unit_price: Number(Number(item.price).toFixed(2))
    }));

    const shippingCost = Math.max(0, Number(shipping?.cost) || 0);
    const phoneDigits = String(customer?.phone || '').replace(/\D/g, '');
    const cepDigits = String(customer?.cep || '').replace(/\D/g, '');

    const preferenceBody = {
      items: mpItems,
      payer: {
        name: customer?.name || 'Cliente',
        phone: phoneDigits ? { number: phoneDigits } : undefined,
        address: cepDigits
          ? {
              zip_code: cepDigits,
              street_name: customer?.street || '',
              street_number: customer?.number || ''
            }
          : undefined
      },
      ...(shippingCost > 0
        ? {
            shipments: {
              mode: 'not_specified',
              cost: Number(shippingCost.toFixed(2))
            }
          }
        : {}),
      external_reference: `exclusiva-${Date.now()}`,
      statement_descriptor: 'EXCLUSIVA HC',
      ...(origin
        ? {
            back_urls: {
              success: `${origin}/?mp_status=approved`,
              failure: `${origin}/?mp_status=failure`,
              pending: `${origin}/?mp_status=pending`
            },
            auto_return: 'approved'
          }
        : {})
    };

    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(preferenceBody)
    });

    const data = await mpResponse.json();

    if (!mpResponse.ok) {
      return res.status(mpResponse.status).json({
        error: data.message || 'Erro ao criar preferência no Mercado Pago',
        details: data
      });
    }

    return res.status(200).json({
      id: data.id,
      init_point: data.init_point,
      sandbox_init_point: data.sandbox_init_point
    });
  } catch (err) {
    console.error('Erro em /api/create-preference:', err);
    return res.status(500).json({ error: 'Falha interna ao comunicar com o Mercado Pago' });
  }
};