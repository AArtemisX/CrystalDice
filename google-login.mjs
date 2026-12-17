export function googleLoginOptions(href) {
  const current = new URL(href);
  const callback = new URL('login.html', current);
  callback.searchParams.set('oauth', 'google');
  const next = current.searchParams.get('next');
  if (next && /^(?!\/|\\|[a-z]+:)[\w.-]+\.html(?:[?#].*)?$/i.test(next)) callback.searchParams.set('next', next);
  return { provider: 'google', options: { redirectTo: callback.href, queryParams: { prompt: 'select_account' } } };
}
export async function startGoogleLogin(client, href) {
  const { error } = await client.auth.signInWithOAuth(googleLoginOptions(href));
  if (error) throw error;
}
