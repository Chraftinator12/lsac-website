const headers = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://hdjektqzwptbgktncygs.supabase.co; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"};
export default {async fetch(request,env){
 if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
 const asset = await env.ASSETS.fetch(request);
 const response = new Response(asset.body,asset); for (const [key,val] of Object.entries(headers)) response.headers.set(key,val);
 if (['/','/kaufvertraege/'].includes(new URL(request.url).pathname) || /\.(html|mjs|js|css|json)$/.test(new URL(request.url).pathname)) response.headers.set('Cache-Control','no-store');
 return response;
}};
