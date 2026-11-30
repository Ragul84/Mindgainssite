import production from '../../worker/index.js';

export default {
  async fetch(request, env, ctx) {
    const response = await production.fetch(request, env, ctx);
    if (response.status === 101) return response;
    const preview = new Response(response.body, response);
    preview.headers.set('X-Robots-Tag', 'noindex, nofollow');
    preview.headers.set('Cache-Control', 'no-store');
    return preview;
  },
};
