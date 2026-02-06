// --- CONFIGURACIÓN DE JUEGO ---

// Factor de inclinación para efecto 2.5D
export const TILT = 0.6; 

export const GAME_CONFIG = {
    MIN_ZOOM: 0.5,
    MAX_ZOOM: 4.0,
    ZOOM_SPEED: 0.001,
    // Sistema de Mapa Continental
    CHUNK_SIZE: 2000, // Tamaño de cada cuadrante de terreno (2000x2000 px)
    RENDER_DISTANCE: 1 // Cuántos chunks alrededor del jugador se cargan (1 = 3x3 chunks)
};

export const MINIMAP_CONFIG = {
    SIZE: 200,          // Tamaño del minimapa en px
    SCALE: 0.05,        // Zoom del minimapa (cuanto más bajo, más área cubre)
    MARGIN: 20,         // Margen desde la esquina izquierda/abajo
    BG_COLOR: "rgba(0, 0, 0, 0.7)",
    BORDER_COLOR: "#00ffc8",
    PLAYER_COLOR: "#ffffff",
    OBJECT_COLOR: "#ffaa00"
};

// --- CONFIGURACIÓN DE FÍSICAS (2D) ---
export const CAR_CONFIG = {
    MAX_SPEED: 5.0,
    ACCELERATION: 0.4,
    FRICTION: 0.85,    
    TURN_SPEED: 0.08,  
    width: 40,         // Tamaño físico del jugador (hitbox)
    height: 40
};

// --- CONFIGURACIÓN DE OBJETOS Y COLISIONES ---
// collision: { w: ancho, h: alto } -> Relativo al centro de la base del objeto
export const OBJECT_CONFIG = {
    tree: {
        width: 160,    // Tamaño visual
        height: 180,
        collision: { w: 30, h: 30 } // Solo el tronco colisiona
    },
    house: {
        width: 250,
        height: 250,
        collision: { w: 180, h: 100 } // La base de la casa colisiona
    }
};

// NOTA: Los ASSETS (SVG strings) ahora se cargan desde mmo_assets.js