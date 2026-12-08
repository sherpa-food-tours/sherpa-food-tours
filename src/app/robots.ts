import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/private/', '/admin/', '/api/'],
      },
      {
        // Buscadores con IA y los agentes que abren una página cuando un usuario pregunta
        // algo en el chat. Son los que pueden citar el sitio y mandar tráfico, así que
        // se nombran aunque el comodín ya los deje pasar: deja la decisión a la vista.
        // GPTBot, Google-Extended y ClaudeBot (abajo) son de entrenamiento; quedan
        // permitidos como estaban, eso es una decisión de negocio y no de este cambio.
        userAgent: [
          'GPTBot', 'Google-Extended', 'PerplexityBot', 'OAI-SearchBot',
          'ChatGPT-User', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User',
        ],
        allow: '/',
        disallow: ['/private/', '/admin/', '/api/'],
      },
      {
        // Allow FacebookBot (Meta link preview crawler - NOT a training bot)
        userAgent: ['FacebookBot'],
        allow: '/',
        disallow: ['/private/', '/admin/', '/api/'],
      },
      {
        // ClaudeBot es el crawler de entrenamiento de Anthropic (la búsqueda y la
        // navegación en vivo son Claude-SearchBot y Claude-User, arriba).
        userAgent: ['ClaudeBot'],
        allow: '/',
        disallow: ['/private/', '/admin/', '/api/'],
      },
      {
        // Block AI training-only crawlers (not search)
        userAgent: ['CCBot', 'anthropic-ai', 'cohere-ai'],
        disallow: ['/'],
      },
    ],
    sitemap: 'https://www.sherpafoodtours.com/sitemap.xml',
  }
}
