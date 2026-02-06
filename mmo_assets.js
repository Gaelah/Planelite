import { PLANTS_ASSETS } from './mmo_assets_plants.js';
import { BUILDINGS_ASSETS } from './mmo_assets_buildings.js';

// Unificamos todos los assets en un solo objeto para facilitar el consumo
export const ASSETS = {
    ...PLANTS_ASSETS,
    ...BUILDINGS_ASSETS
};