import { CAR_CONFIG } from './mmo_config.js';

// Definimos TILT aquí también o lo importamos si está en config.
// Lo defino aquí para asegurar que el cálculo del mouse sea exacto al que tenías.
const TILT = 0.6; 
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4.0;

export function setupInputs(canvas, gameState) {
    // Teclado
    window.addEventListener('keydown', e => {
        if(gameState.keys.hasOwnProperty(e.key.toLowerCase())) {
            gameState.keys[e.key.toLowerCase()] = true;
            // Cancelar piloto automatico si toco teclas
            gameState.me.targetX = null; 
        }
    });

    window.addEventListener('keyup', e => {
        if(gameState.keys.hasOwnProperty(e.key.toLowerCase())) {
            gameState.keys[e.key.toLowerCase()] = false;
        }
    });

    // Zoom con Rueda
    window.addEventListener('wheel', e => {
        const zoomSpeed = 0.001;
        gameState.cameraZoom -= e.deltaY * zoomSpeed;

        // Limitar zoom
        if (gameState.cameraZoom < MIN_ZOOM) gameState.cameraZoom = MIN_ZOOM;
        if (gameState.cameraZoom > MAX_ZOOM) gameState.cameraZoom = MAX_ZOOM;
    }, { passive: true });

    // Click to Move (Lógica 2.5D corregida)
    canvas.addEventListener('mousedown', e => {
        const screenCenterX = canvas.width / 2;
        const screenCenterY = canvas.height / 2;
        
        // Convertir coordenadas de pantalla a coordenadas de mundo
        const clickWorldX = (e.clientX - screenCenterX) / gameState.cameraZoom + gameState.me.x;
        // Dividimos por TILT para "des-aplastar" el clic y coincidir con el suelo
        const clickWorldY = (e.clientY - screenCenterY) / (gameState.cameraZoom * TILT) + gameState.me.y;

        gameState.me.targetX = clickWorldX;
        gameState.me.targetY = clickWorldY;
    });
}

export function updatePhysics(me, keys) {
    // 1. Piloto Automático (Click)
    if (me.targetX !== null) {
        const dx = me.targetX - me.x;
        const dy = me.targetY - me.y;
        const dist = Math.sqrt(dx*dx + dy*dy);

        // Si estamos muy cerca, paramos en seco
        if (dist < 5) {
            me.x = me.targetX; 
            me.y = me.targetY;
            me.targetX = null;
            me.velocity = 0;
            keys.w = false; 
        } else {
            const targetRot = Math.atan2(dy, dx); 
            // Rotación suave
            let diff = targetRot - me.rotation;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            
            me.rotation += diff * 0.1;
            keys.w = true; 
        }
    } else {
        // Reset si no hay click
        if (!keys.w && !keys.s) keys.w = false;
    }

    // 2. Movimiento Manual
    if (keys.a) me.rotation -= CAR_CONFIG.TURN_SPEED;
    if (keys.d) me.rotation += CAR_CONFIG.TURN_SPEED;

    let acceleration = 0;
    if (keys.w) acceleration = CAR_CONFIG.ACCELERATION;
    if (keys.s) acceleration = -CAR_CONFIG.ACCELERATION;

    me.velocity += acceleration;
    me.velocity *= CAR_CONFIG.FRICTION; // Fricción

    // Limitar velocidad
    if (me.velocity > CAR_CONFIG.MAX_SPEED) me.velocity = CAR_CONFIG.MAX_SPEED;
    if (me.velocity < -CAR_CONFIG.MAX_SPEED) me.velocity = -CAR_CONFIG.MAX_SPEED;

    // Actualizar X, Y basado en rotación
    me.x += Math.cos(me.rotation) * me.velocity;
    me.y += Math.sin(me.rotation) * me.velocity;
}