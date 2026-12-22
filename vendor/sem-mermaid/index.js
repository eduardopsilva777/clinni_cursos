// Substitui o conversor de diagramas Mermaid do Excalidraw, que a Clinni não usa e que traz
// dezenas de dependências, algumas com falhas de segurança conhecidas.
export const parseMermaidToExcalidraw = () => Promise.reject(new Error('Diagramas Mermaid não estão disponíveis.'));
