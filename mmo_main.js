import { TILT, MINIMAP_CONFIG } from './mmo_config.js';
import { Environment } from './mmo_environment.js';
import { updatePhysics } from './mmo_physics.js';
import { setupInputs } from './mmo_input.js';
import { initNetwork } from './mmo_network.js';

// --- ESTADO GLOBAL ---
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
    players: {} 
};

// Datos de Identidad
let myId = 'player_' + Math.random().toString(36).substr(2, 9);
let myName = "Anon";
let mySkin = "manu";

// Input State
const keys = { w: false, a: false, s: false, d: false };

// Referencias DOM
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
    
    initGame();
});

function initGame() {
    resize();
    window.addEventListener('resize', resize);
    
    environment = new Environment();

    setupInputs(canvas, gameState, keys);

    initNetwork(myId, myName, mySkin, gameState.me, (serverPlayers) => {
        gameState.players = serverPlayers;
    });

    requestAnimationFrame(gameLoop);
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// --- GAME LOOP ---

function gameLoop() {
    // 1. Obtener objetos visibles (Optimización Continental)
    // Pasamos la cámara y zoom para saber qué chunks cargar
    const visibleObjects = environment.getVisibleObjects(
        gameState.me.x, 
        gameState.me.y, 
        canvas.width, 
        canvas.height, 
        gameState.cameraZoom
    );

    // 2. Lógica Física (Usando solo objetos visibles para colisiones)
    updatePhysics(gameState.me, keys, visibleObjects);

    // 3. Limpiar
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 4. Render FONDO
    environment.drawGround(ctx, gameState.me.x, gameState.me.y, canvas.width, canvas.height, gameState.cameraZoom);

    // 5. Render UNIFICADO (Jugadores + Objetos Visibles)
    const renderList = [];
    
    // A. Agregar Entorno Visible
    visibleObjects.forEach(obj => {
        renderList.push({
            type: 'object',
            ...obj,
        });
    });

    // B. Agregarme a mí
    renderList.push({ type: 'player', ...gameState.me, id: myId, name: myName, skin: mySkin, isMe: true });

    // C. Agregar otros jugadores
    Object.keys(gameState.players).forEach(key => {
        if (key !== myId) {
            renderList.push({ type: 'player', ...gameState.players[key], isMe: false });
        }
    });

    // D. ORDENAR POR Y (Profundidad)
    renderList.sort((a, b) => a.y - b.y);

    // E. Dibujar todo
    renderList.forEach(entity => {
        if (entity.type === 'player') {
            drawPlayer(entity);
        } else {
            drawWorldObject(entity);
        }
    });

    // 6. UI Marcador de Click
    if (gameState.me.targetX !== null) {
        const screenX = (gameState.me.targetX - gameState.me.x) * gameState.cameraZoom + canvas.width / 2;
        const screenY = (gameState.me.targetY - gameState.me.y) * gameState.cameraZoom * TILT + canvas.height / 2;
        
        ctx.strokeStyle = "#00ffc8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, 10, 10 * TILT, 0, 0, Math.PI*2);
        ctx.stroke();
    }

    // 7. DIBUJAR MINIMAPA (Nueva UI)
    // Le pasamos los objetos visibles para que muestre casas cercanas
    drawMinimap(visibleObjects);

    requestAnimationFrame(gameLoop);
}

function drawWorldObject(obj) {
    const zoom = gameState.cameraZoom;
    const screenX = (obj.x - gameState.me.x) * zoom + canvas.width / 2;
    const screenY = (obj.y - gameState.me.y) * zoom * TILT + canvas.height / 2;

    const renderW = obj.width * zoom;
    const renderH = obj.height * zoom;

    const margin = 200 * zoom;
    if (screenX < -margin || screenX > canvas.width + margin || 
        screenY < -margin || screenY > canvas.height + margin) return;

    const yOffset = (obj.visualYOffset || obj.height) * zoom * TILT; 

    ctx.drawImage(
        obj.img, 
        screenX - renderW / 2, 
        screenY - renderH + (20 * zoom),
        renderW, 
        renderH
    );
}

function drawPlayer(p) {
    const zoom = gameState.cameraZoom;
    const screenX = (p.x - gameState.me.x) * zoom + canvas.width / 2;
    const screenY = (p.y - gameState.me.y) * zoom * TILT + canvas.height / 2;

    const size = 60 * zoom; 

    if (screenX < -size || screenX > canvas.width + size || 
        screenY < -size || screenY > canvas.height + size) return;

    ctx.save();
    ctx.translate(screenX, screenY);
    
    // Sombra
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 0, size/2, (size/2) * TILT, 0, 0, Math.PI*2);
    ctx.fill();

    // Sprite
    const img = skinImages[p.skin] || skinImages['manu'];
    try {
        ctx.drawImage(img, -size/2, -size + (10 * zoom), size, size);
    } catch (e) {
        ctx.fillStyle = "red";
        ctx.fillRect(-size/2, -size/2, size, size);
    }

    ctx.restore();

    // Nombre
    ctx.fillStyle = "white";
    ctx.font = `bold ${14 * zoom}px Arial`; 
    ctx.textAlign = "center";
    ctx.strokeStyle = "black";
    ctx.lineWidth = 2;
    ctx.strokeText(p.name, screenX, screenY - (size * 0.9));
    ctx.fillText(p.name, screenX, screenY - (size * 0.9));
}

// --- FUNCIÓN DE MINIMAPA ---
function drawMinimap(nearbyObjects) {
    const { SIZE, MARGIN, SCALE, BG_COLOR, BORDER_COLOR, PLAYER_COLOR, OBJECT_COLOR } = MINIMAP_CONFIG;

    // Posición del minimapa en pantalla (Esquina Inferior Izquierda)
    const mapX = MARGIN;
    const mapY = canvas.height - SIZE - MARGIN;

    ctx.save();

    // 1. Fondo y Clipping
    ctx.beginPath();
    ctx.rect(mapX, mapY, SIZE, SIZE);
    ctx.fillStyle = BG_COLOR;
    ctx.fill();
    ctx.strokeStyle = BORDER_COLOR;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Todo lo que se dibuje después se corta si sale del cuadrado
    ctx.clip(); 

    // 2. Centro del minimapa (coordenada local dentro del recuadro)
    const centerX = mapX + SIZE / 2;
    const centerY = mapY + SIZE / 2;

    // 3. Dibujar objetos cercanos (Casas principalmente)
    // No dibujamos árboles en el minimapa para no ensuciar, o podríamos dibujar solo casas
    nearbyObjects.forEach(obj => {
        if (obj.type === 'house') {
            // Posición relativa al jugador
            const relX = (obj.x - gameState.me.x) * SCALE;
            const relY = (obj.y - gameState.me.y) * SCALE;

            ctx.fillStyle = OBJECT_COLOR;
            ctx.fillRect(centerX + relX - 3, centerY + relY - 3, 6, 6);
        }
    });

    // 4. Dibujar otros jugadores
    Object.keys(gameState.players).forEach(key => {
        const p = gameState.players[key];
        if (key !== myId) {
            const relX = (p.x - gameState.me.x) * SCALE;
            const relY = (p.y - gameState.me.y) * SCALE;

            ctx.fillStyle = "red";
            ctx.beginPath();
            ctx.arc(centerX + relX, centerY + relY, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // 5. Dibujar Jugador (Siempre en el centro)
    ctx.fillStyle = PLAYER_COLOR;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Flecha de dirección del jugador
    const arrowLen = 8;
    ctx.strokeStyle = PLAYER_COLOR;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + Math.cos(gameState.me.rotation) * arrowLen,
        centerY + Math.sin(gameState.me.rotation) * arrowLen
    );
    ctx.stroke();

    ctx.restore();
}