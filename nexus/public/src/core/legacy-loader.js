// Carrega os blocos clássicos legados em ordem determinística.
// Essa ponte mantém o escopo compartilhado usado pela v5 enquanto a migração para módulos puros é incremental.
export function loadLegacyScripts(paths, onProgress = () => {}) {
  return paths.reduce((chain, path, index) => chain.then(() => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(path, document.baseURI).href;
    script.async = false;
    script.dataset.nexusLegacyModule = String(index + 1);
    script.onload = () => { onProgress(path, index + 1, paths.length); resolve(); };
    script.onerror = () => reject(new Error(`Falha ao carregar módulo NEXUS: ${path}`));
    document.body.appendChild(script);
  })), Promise.resolve());
}
