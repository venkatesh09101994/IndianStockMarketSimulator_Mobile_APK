/** Minimal resolver for running project TS modules directly under Node. */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const url = new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href;
    return nextResolve(url, context);
  }
  if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/i.test(specifier)) {
    const url = new URL(`${specifier}.ts`, context.parentURL).href;
    return nextResolve(url, context);
  }
  return nextResolve(specifier, context);
}
