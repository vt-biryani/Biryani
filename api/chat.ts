type ApiRequest = {
  method?: string
  body?: unknown
}

type ApiResponse = {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return res.status(503).json({ error: 'AI is not configured yet. Add OPENAI_API_KEY in Vercel settings.' })
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    message?: unknown
    menu?: unknown
  }
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : ''
  if (!message) {
    return res.status(400).json({ error: 'Please enter a food preference or question.' })
  }

  const menu = Array.isArray(body.menu)
    ? body.menu.slice(0, 100).map((item: any) => ({
        name: String(item?.name ?? '').slice(0, 80),
        category: String(item?.category ?? '').slice(0, 40),
        price: Number(item?.price),
      })).filter((item: { name: string; price: number }) => item.name && Number.isFinite(item.price) && item.price > 0)
    : []

  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-6.3-astra',
        instructions: [
          'You are MRK Biryani restaurant’s friendly food assistant.',
          'Reply naturally in the same language as the customer (Hindi, Hinglish, or English).',
          'Recommend only dishes present in the supplied available menu. Never invent dishes, prices, ingredients, or availability.',
          'Respect the customer’s budget and vegetarian/non-vegetarian preferences. Prices are in Indian rupees (₹).',
          'If no menu item fits, say so honestly and suggest the closest available option without exceeding the budget.',
          'Keep replies concise, warm, and useful. Mention exact menu item names and prices when recommending.',
          'Do not claim to place an order or process payment. Invite the customer to use the Add button in the POS if they want to order.',
        ].join(' '),
        input: `Available menu (JSON): ${JSON.stringify(menu)}\n\nCustomer message: ${message}`,
        max_output_tokens: 350,
      }),
    })

    const result = await upstream.json()
    if (!upstream.ok) {
      console.error('OpenAI API request failed:', result?.error?.code || upstream.status)
      return res.status(502).json({ error: 'The AI service could not respond. Please try again in a moment.' })
    }

    const reply = Array.isArray(result.output)
      ? result.output.flatMap((item: any) => Array.isArray(item.content) ? item.content : [])
          .filter((part: any) => part.type === 'output_text')
          .map((part: any) => part.text)
          .join('\n').trim()
      : ''

    if (!reply) {
      return res.status(502).json({ error: 'The AI returned an empty reply. Please try again.' })
    }

    return res.status(200).json({ reply })
  } catch (error) {
    console.error('Food assistant error:', error instanceof Error ? error.message : 'Unknown error')
    return res.status(500).json({ error: 'Something went wrong while contacting the AI service.' })
  }
}
