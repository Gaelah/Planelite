// IMPORTAR MÓDULOS REFACTORIZADOS
import { Environment } from './mmo_environment.js';
import { initNetwork } from './mmo_network.js';
import { updatePhysics, setupInputs } from './mmo_logic.js';

// CONSTANTES VISUALES
const TILT = 0.6; // Debe coincidir para el renderizado

// --- VARIABLES DE ESTADO (GAME STATE) ---
// Agrupamos el estado para pasarlo fácilmente a physics y inputs
const gameState = {
    cameraZoom: 1.0,
    me: {
        x: 0,
        y: 0,
        rotation: 0,
        velocity: 0,
        targetX: null,
        targetY: null
    },
    keys: { w: false, a: false, s: false, d: false },
    players: {} // Jugadores remotos
};

let myId = 'player_' + Math.random().toString(36).substr(2, 9);
let myName = "Anon";
let mySkin = "manu";

// Canvas & UI
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const uiContainer = document.getElementById('ui-container');
const btnEnter = document.getElementById('btn-enter');
const inputName = document.getElementById('username');
const selectCar = document.getElementById('car-select');

let environment;

// Imágenes de personajes
const skinImages = {};
['belen', 'chatter', 'coco', 'manu', 'monta', 'urtza'].forEach(key => {
    skinImages[key] = new Image();
    skinImages[key].src = `${key}.png`;
});

// --- INICIO ---

btnEnter.addEventListener('click', () => {
    const name = inputName.value.trim();
    if (!name) return;
    myName = name;
    mySkin = selectCar.value;

    uiContainer.style.display = 'none';
    canvas.style.display = 'block';
    
    // Iniciar
    initGame();
});

function initGame() {
    resize();
    window.addEventListener('resize', resize);
    
    environment = new Environment();

    // 1. Iniciar Inputs (Le pasamos el gameState para que lo modifique)
    setupInputs(canvas, gameState);

    // 2. Iniciar Red
    initNetwork(myId, myName, mySkin, gameState.me, (serverPlayers) => {
        gameState.players = serverPlayers;
    });

    // 3. Bucle
    requestAnimationFrame(gameLoop);
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// --- BUCLE PRINCIPAL (GAME LOOP) ---

function gameLoop() {
    // 1. Lógica (Física)
    updatePhysics(gameState.me, gameState.keys);

    // 2. Limpiar
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 3. Render Entorno (Pasamos mi posición como "cámara" y el ZOOM)
    environment.draw(ctx, gameState.me.x, gameState.me.y, canvas.width, canvas.height, gameState.cameraZoom);

    // 4. Render Jugadores (incluyéndome)
    const renderList = [];
    
    // Agregarme a mí
    renderList.push({ ...gameState.me, id: myId, name: myName, skin: mySkin, isMe: true });

    // Agregar otros
    Object.keys(gameState.players).forEach(key => {
        if (key !== myId) {
            renderList.push({ ...gameState.players[key], isMe: false });
        }
    });

    // Ordenar por Y para efecto de profundidad (IMPRESCINDIBLE EN 2.5D)
    renderList.sort((a, b) => a.y - b.y);

    renderList.forEach(p => drawPlayer(p));

    // 5. UI (Click Marker)
    if (gameState.me.targetX !== null) {
        // Aplicar zoom Y TILT a la posición del marcador
        const screenX = (gameState.me.targetX - gameState.me.x) * gameState.cameraZoom + canvas.width / 2;
        const screenY = (gameState.me.targetY - gameState.me.y) * gameState.cameraZoom * TILT + canvas.height / 2;
        
        ctx.strokeStyle = "#00ffc8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        
        // Dibujamos una elipse para el marcador también (perspectiva)
        ctx.ellipse(screenX, screenY, 10, 10 * TILT, 0, 0, Math.PI*2);
        ctx.stroke();
    }

    requestAnimationFrame(gameLoop);
}

function drawPlayer(p) {
    // Calcular posición en pantalla aplicando ZOOM y TILT
    const screenX = (p.x - gameState.me.x) * gameState.cameraZoom + canvas.width / 2;
    const screenY = (p.y - gameState.me.y) * gameState.cameraZoom * TILT + canvas.height / 2;

    const size = 60 * gameState.cameraZoom; 

    // Si está fuera de pantalla, no dibujar (Optimización)
    if (screenX < -size || screenX > canvas.width + size || 
        screenY < -size || screenY > canvas.height + size) return;

    ctx.save();
    // Nos movemos al punto donde están los pies del jugador
    ctx.translate(screenX, screenY);
    
    // Sombra (Ovalo aplastado)
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    // La sombra sí se aplasta para seguir la perspectiva del suelo
    ctx.ellipse(0, 0, size/2, (size/2) * TILT, 0, 0, Math.PI*2);
    ctx.fill();

    // Sprite
    // El personaje NO se aplasta (para que parezca de pie verticalmente)
    // Dibujamos la imagen hacia arriba desde el punto (0,0)
    const img = skinImages[p.skin] || skinImages['manu'];
    
    try {
        ctx.drawImage(img, -size/2, -size/2, size, size);
    } catch (e) {
        ctx.fillStyle = "red";
        ctx.fillRect(-size/2, -size/2, size, size);
    }

    ctx.restore();

    // Nombre
    ctx.fillStyle = "white";
    ctx.font = `bold ${14 * gameState.cameraZoom}px Arial`; 
    ctx.textAlign = "center";
    ctx.fillText(p.name, screenX, screenY - (40 * gameState.cameraZoom));
}