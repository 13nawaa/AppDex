const deploymentUrl = new URL(process.env.APPDEX_SITE_URL || 'https://appdex.thrivinglapis64.chatgpt.site/');

if (deploymentUrl.protocol !== 'https:' || deploymentUrl.username || deploymentUrl.password || deploymentUrl.search || deploymentUrl.hash) {
  throw new Error('APPDEX_SITE_URL must be an HTTPS URL without credentials, a query, or a fragment.');
}

if (!deploymentUrl.pathname.endsWith('/')) deploymentUrl.pathname += '/';

export { deploymentUrl };
