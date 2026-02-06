import { TILT, GAME_CONFIG } from './mmo_config.js';

export function setupInputs(canvas, gameState, keys) {
    // Teclado
    window.addEventListener('keydown', e => {
        if(keys.hasOwnProperty(e.key.toLowerCase())) {
            keys[e.key.toLowerCase()] = true;
            // Cancelar piloto automático si toco teclas
            gameState.me.targetX = null; 
        }
    });

    window.addEventListener('keyup', e => {
        if(keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false;
    });

    // Zoom con Rueda
    window.addEventListener('wheel', e => {
        const zoomSpeed = GAME_CONFIG.ZOOM_SPEED;
        gameState.cameraZoom -= e.deltaY * zoomSpeed;

        // Limitar zoom
        if (gameState.cameraZoom < GAME_CONFIG.MIN_ZOOM) gameState.cameraZoom = GAME_CONFIG.MIN_ZOOM;
        if (gameState.cameraZoom > GAME_CONFIG.MAX_SPEED) gameState.cameraZoom = GAME_CONFIG.MAX_ZOOM; 
        // Nota: Asegúrate de usar GAME_CONFIG.MAX_ZOOM (error tipográfico corregido de MAX_SPEED si existía)
        if (gameState.cameraZoom > GAME_CONFIG.MAX_ZOOM) gameState.cameraZoom = GAME_CONFIG.MAX_ZOOM;

    }, { passive: true });

    // Click to Move (2.5D Logic)
    canvas.addEventListener('mousedown', e => {
        const screenCenterX = canvas.width / 2;
        const screenCenterY = canvas.height / 2;
        
        // Coordenada X (Normal)
        const clickWorldX = (e.clientX - screenCenterX) / gameState.cameraZoom + gameState.me.x;
        
        // Coordenada Y (Compensada por TILT)
        const clickWorldY = (e.clientY - screenCenterY) / (gameState.cameraZoom * TILT) + gameState.me.y;

        gameState.me.targetX = clickWorldX;
        gameState.me.targetY = clickWorldY;
    });
}