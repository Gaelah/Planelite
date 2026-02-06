import { CAR_CONFIG } from './mmo_config.js';

export function updatePhysics(me, keys, worldObjects) {
    // 1. Piloto Automático (Click)
    if (me.targetX !== null) {
        const dx = me.targetX - me.x;
        const dy = me.targetY - me.y;
        const dist = Math.sqrt(dx*dx + dy*dy);

        // Si estamos muy cerca, paramos
        if (dist < 5) {
            me.x = me.targetX; 
            me.y = me.targetY;
            me.targetX = null;
            me.velocity = 0;
            keys.w = false; 
        } else {
            const targetRot = Math.atan2(dy, dx); 
            let diff = targetRot - me.rotation;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            
            me.rotation += diff * 0.1;
            keys.w = true; 
        }
    } else {
        if (!keys.w && !keys.s) keys.w = false;
    }

    // 2. Movimiento Manual (Teclado)
    if (keys.a) me.rotation -= CAR_CONFIG.TURN_SPEED;
    if (keys.d) me.rotation += CAR_CONFIG.TURN_SPEED;

    let acceleration = 0;
    if (keys.w) acceleration = CAR_CONFIG.ACCELERATION;
    if (keys.s) acceleration = -CAR_CONFIG.ACCELERATION;

    // Calcular velocidad futura propuesta
    let nextVelocity = me.velocity + acceleration;
    nextVelocity *= CAR_CONFIG.FRICTION;

    if (nextVelocity > CAR_CONFIG.MAX_SPEED) nextVelocity = CAR_CONFIG.MAX_SPEED;
    if (nextVelocity < -CAR_CONFIG.MAX_SPEED) nextVelocity = -CAR_CONFIG.MAX_SPEED;

    // Calcular posición futura propuesta
    const nextX = me.x + Math.cos(me.rotation) * nextVelocity;
    const nextY = me.y + Math.sin(me.rotation) * nextVelocity;

    // 3. DETECCIÓN DE COLISIONES
    // Verificamos si la nueva posición entra en la caja de colisión de algún objeto
    if (!checkCollision(nextX, nextY, worldObjects)) {
        // Si no hay colisión, aplicamos el movimiento
        me.x = nextX;
        me.y = nextY;
        me.velocity = nextVelocity;
    } else {
        // Si hay colisión, paramos (o podríamos deslizar, pero por ahora paramos en seco)
        me.velocity = 0;
        me.targetX = null; // Cancelar movimiento automático si choca
    }
}

// Función auxiliar para comprobar AABB (Axis-Aligned Bounding Box)
function checkCollision(x, y, objects) {
    // Radio del jugador (asumimos un círculo/cuadrado pequeño en los pies)
    const playerRadius = 15; 

    for (let obj of objects) {
        if (obj.collision) {
            // La posición obj.x, obj.y es el CENTRO de la base del objeto
            // Calculamos los bordes de la caja de colisión del objeto
            const left = obj.x - obj.collision.w / 2;
            const right = obj.x + obj.collision.w / 2;
            const top = obj.y - obj.collision.h / 2; // Centrado en Y también respecto al punto base
            const bottom = obj.y + obj.collision.h / 2;

            // Chequeo simple: ¿Está el punto (x,y) del jugador dentro del rectángulo?
            // Añadimos el radio del jugador para que choque con el borde de su cuerpo, no su centro exacto
            if (x + playerRadius > left && x - playerRadius < right &&
                y + playerRadius > top && y - playerRadius < bottom) {
                return true; // Hay colisión
            }
        }
    }
    return false; // Camino libre
}