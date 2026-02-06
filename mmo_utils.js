// --- UTILIDADES ---

export function svgToImage(svgString) {
    const img = new Image();
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.src = url;
    return img;
}

// Función de aleatoriedad determinista basada en coordenadas (Pseudo-Random)
// Nos permite generar un mapa infinito que siempre es igual en las mismas coordenadas
export function pseudoRandom(x, y) {
    let n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453123;
    return n - Math.floor(n);
}

// Devuelve true/false con una probabilidad basada en la semilla
export function chance(x, y, probability) {
    return pseudoRandom(x, y) < probability;
}