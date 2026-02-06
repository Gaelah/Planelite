import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { 
    getDatabase, 
    ref, 
    onValue, 
    onDisconnect, 
    update
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

// --- CONFIGURACIÓN FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyBxlmzjYjOEAwc_DVtFpt9DnN7XnuRkbKw",
    authDomain: "silenos-fc5e5.firebaseapp.com",
    databaseURL: "https://silenos-fc5e5-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "silenos-fc5e5",
    storageBucket: "silenos-fc5e5.firebasestorage.app",
    messagingSenderId: "314671855826",
    appId: "1:314671855826:web:ea0af5cd962baa1fd6150b",
    measurementId: "G-V636CRYZ8X"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let myPlayerRef = null;
let allPlayersRef = ref(db, 'mmo_world/players');

// Función para iniciar la red
// Recibe los datos del jugador y un callback para cuando los otros jugadores cambien
export function initNetwork(myId, myName, mySkin, me, onPlayersUpdate) {
    myPlayerRef = ref(db, `mmo_world/players/${myId}`);
    
    // Si me desconecto, borrame de la BD
    onDisconnect(myPlayerRef).remove();

    // Escuchar cambios en la lista de jugadores (Remote Players)
    onValue(allPlayersRef, (snapshot) => {
        const data = snapshot.val() || {};
        if (onPlayersUpdate) {
            onPlayersUpdate(data);
        }
    });

    // Enviar mi posición cada 50ms (Loop de Red)
    setInterval(() => {
        update(myPlayerRef, {
            id: myId,
            name: myName,
            skin: mySkin,
            x: me.x,
            y: me.y,
            rotation: me.rotation,
            timestamp: Date.now()
        });
    }, 50);
}