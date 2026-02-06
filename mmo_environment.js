import { TILT, OBJECT_CONFIG, GAME_CONFIG } from './mmo_config.js';
import { ASSETS } from './mmo_assets.js';
import { svgToImage, pseudoRandom, chance } from './mmo_utils.js';

// Cargamos las imágenes al inicio
const imgTree = svgToImage(ASSETS.TREE);
const imgHouse = svgToImage(ASSETS.HOUSE);

export class Environment {
    constructor() {
        // Almacenamos los chunks generados en memoria
        this.chunks = {}; 
        this.chunkSize = GAME_CONFIG.CHUNK_SIZE;
    }

    // Devuelve SOLO los objetos de los chunks que estás viendo
    getVisibleObjects(cameraX, cameraY, screenW, screenH, zoom) {
        const visibleObjects = [];

        // Calcular coordenada de chunk actual
        const currentChunkX = Math.floor(cameraX / this.chunkSize);
        const currentChunkY = Math.floor(cameraY / this.chunkSize);

        // Radio de carga (Render Distance)
        const range = GAME_CONFIG.RENDER_DISTANCE; 

        for (let x = currentChunkX - range; x <= currentChunkX + range; x++) {
            for (let y = currentChunkY - range; y <= currentChunkY + range; y++) {
                const chunkId = `${x}_${y}`;
                
                // Lazy Loading: Si no existe, lo creamos
                if (!this.chunks[chunkId]) {
                    this.chunks[chunkId] = this.generateChunk(x, y);
                }

                visibleObjects.push(...this.chunks[chunkId]);
            }
        }

        return visibleObjects;
    }

    // Lógica principal de generación de mundo
    generateChunk(chunkX, chunkY) {
        const chunkObjects = [];
        const startX = chunkX * this.chunkSize;
        const startY = chunkY * this.chunkSize;
        const endX = startX + this.chunkSize;
        const endY = startY + this.chunkSize;

        // ¿Es este el Chunk Central (Spawn)?
        const isSpawn = (chunkX === 0 && chunkY === 0);

        if (isSpawn) {
            // --- DISEÑO DE LA PLAZA CENTRAL ---
            // En el chunk 0,0 no usamos aleatoriedad total, diseñamos la plaza.
            const plazaRadius = 600; // Radio libre de árboles salvajes

            // 1. Anillo de Árboles decorativos alrededor de la plaza
            const treesInRing = 24;
            for (let i = 0; i < treesInRing; i++) {
                const angle = (i / treesInRing) * Math.PI * 2;
                // Un círculo perfecto de árboles
                chunkObjects.push({
                    type: 'tree',
                    img: imgTree,
                    x: Math.cos(angle) * 550, // Radio del anillo
                    y: Math.sin(angle) * 550,
                    width: OBJECT_CONFIG.tree.width,
                    height: OBJECT_CONFIG.tree.height,
                    collision: OBJECT_CONFIG.tree.collision,
                    visualYOffset: OBJECT_CONFIG.tree.height - 10
                });
            }

            // 2. Edificios Importantes (Tiendas/Casas de la plaza)
            // Colocamos casas en los puntos cardinales y diagonales
            const dist = 700;
            const housePositions = [
                {x: 0, y: -dist}, {x: 0, y: dist}, // Norte, Sur
                {x: -dist, y: 0}, {x: dist, y: 0}, // Oeste, Este
                {x: -dist, y: -dist}, {x: dist, y: -dist}, // Esquinas
                {x: -dist, y: dist}, {x: dist, y: dist}
            ];

            housePositions.forEach(pos => {
                chunkObjects.push({
                    type: 'house',
                    img: imgHouse,
                    x: pos.x,
                    y: pos.y,
                    width: OBJECT_CONFIG.house.width,
                    height: OBJECT_CONFIG.house.height,
                    collision: OBJECT_CONFIG.house.collision,
                    visualYOffset: OBJECT_CONFIG.house.height - 20
                });
            });

            // 3. Rellenar el resto del chunk (fuera de la plaza) con árboles normales
            this.fillWithNature(chunkObjects, startX, startY, endX, endY, chunkX, chunkY, plazaRadius + 100);

        } else {
            // --- GENERACIÓN SALVAJE (Otros Chunks) ---
            // Llenar todo con naturaleza sin respetar centro
            this.fillWithNature(chunkObjects, startX, startY, endX, endY, chunkX, chunkY, 0);
        }

        return chunkObjects;
    }

    // Función auxiliar para rellenar huecos con naturaleza procedimental
    fillWithNature(list, startX, startY, endX, endY, cX, cY, safeZoneRadius) {
        const density = 200; 
        
        for (let x = startX; x < endX; x += density) {
            for (let y = startY; y < endY; y += density) {
                
                // Si estamos en el chunk central, calculamos distancia al centro para no invadir la plaza
                if (safeZoneRadius > 0) {
                    const distToZero = Math.sqrt(x*x + y*y);
                    if (distToZero < safeZoneRadius) continue;
                }

                // Generación Aleatoria Determinista (Semilla basada en coordenadas)
                if (chance(x, y, 0.55)) { // 55% prob de árbol
                    const offsetX = pseudoRandom(x, y) * density;
                    const offsetY = pseudoRandom(y, x) * density;
                    
                    list.push({
                        type: 'tree',
                        img: imgTree,
                        x: x + offsetX,
                        y: y + offsetY,
                        width: OBJECT_CONFIG.tree.width,
                        height: OBJECT_CONFIG.tree.height,
                        collision: OBJECT_CONFIG.tree.collision,
                        visualYOffset: OBJECT_CONFIG.tree.height - 10
                    });
                }
            }
        }

        // Casas raras en el mundo salvaje
        if (chance(cX, cY, 0.25)) { // 25% prob por chunk
            const hX = startX + pseudoRandom(cX, cY) * (this.chunkSize - 300);
            const hY = startY + pseudoRandom(cY, cX) * (this.chunkSize - 300);
            
            // Chequeo extra para no poner casas encima de la plaza si cae cerca
            const dist = Math.sqrt(hX*hX + hY*hY);
            if (dist > safeZoneRadius) {
                list.push({
                    type: 'house',
                    img: imgHouse,
                    x: hX,
                    y: hY,
                    width: OBJECT_CONFIG.house.width,
                    height: OBJECT_CONFIG.house.height,
                    collision: OBJECT_CONFIG.house.collision,
                    visualYOffset: OBJECT_CONFIG.house.height - 20
                });
            }
        }
    }

    drawGround(ctx, cameraX, cameraY, screenW, screenH, zoom) {
        // 1. Fondo Verde Oscuro (Césped)
        ctx.fillStyle = "#2b4a2c"; 
        ctx.fillRect(0, 0, screenW, screenH);

        // 2. Rejilla
        this.drawGrid(ctx, cameraX, cameraY, screenW, screenH, zoom);

        // 3. SUELO DE LA PLAZA (Solo si estamos cerca del centro)
        const distToCenter = Math.sqrt(cameraX*cameraX + cameraY*cameraY);
        
        // Dibujamos el suelo de la plaza si está en rango visual (aprox)
        if (distToCenter < 2500) { 
            ctx.save();
            const pX = (0 - cameraX) * zoom + screenW / 2;
            const pY = (0 - cameraY) * zoom * TILT + screenH / 2;
            
            // Radio visual de la plaza (coincide con el anillo de árboles)
            const pRadius = 550 * zoom; 

            // -- Pavimento de Piedra --
            ctx.fillStyle = "rgba(80, 80, 90, 0.5)"; // Gris oscuro piedra
            ctx.beginPath();
            ctx.ellipse(pX, pY, pRadius, pRadius * TILT, 0, 0, Math.PI * 2);
            ctx.fill();

            // -- Borde de la Plaza --
            ctx.strokeStyle = "rgba(150, 150, 150, 0.3)";
            ctx.lineWidth = 8 * zoom;
            ctx.stroke();

            // -- Punto Central de Spawn (Decorativo) --
            ctx.fillStyle = "rgba(0, 255, 200, 0.1)"; // Luz tenue
            ctx.beginPath();
            ctx.ellipse(pX, pY, 80 * zoom, 80 * zoom * TILT, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Marca central
            ctx.fillStyle = "#00ffc8";
            ctx.beginPath();
            ctx.arc(pX, pY, 5 * zoom, 0, Math.PI*2);
            ctx.fill();

            ctx.restore();
        }
    }

    drawGrid(ctx, camX, camY, w, h, zoom) {
        const step = 200 * zoom; 
        ctx.strokeStyle = "rgba(0,0,0,0.1)";
        ctx.lineWidth = 1;

        // Grid Vertical Infinita
        const startX = Math.floor((camX - (w/2)/zoom) / 200) * 200;
        const endX = Math.floor((camX + (w/2)/zoom) / 200) * 200;

        ctx.beginPath();
        for (let worldX = startX; worldX <= endX; worldX += 200) {
            const screenX = (worldX - camX) * zoom + w / 2;
            ctx.moveTo(screenX, 0); 
            ctx.lineTo(screenX, h);
        }

        // Grid Horizontal Infinita
        const worldTop = camY - (h/2) / (zoom * TILT);
        const worldBottom = camY + (h/2) / (zoom * TILT);
        const startY = Math.floor(worldTop / 200) * 200;

        for (let worldY = startY; worldY < worldBottom; worldY += 200) {
            const screenY = (worldY - camY) * zoom * TILT + h / 2;
            ctx.moveTo(0, screenY);
            ctx.lineTo(w, screenY);
        }

        ctx.stroke();
    }
}