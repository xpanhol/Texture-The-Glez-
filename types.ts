export type MapId = 'albedo' | 'normal' | 'roughness' | 'bump' | 'height' | 'ao' | 'metallic';

export type Preview3DModel = 'Sphere' | 'Cube' | 'Plane';

export interface MapControl {
    label: string;
    id: keyof MapSettings;
    type: 'range' | 'checkbox' | 'select';
    min?: number;
    max?: number;
    step?: number;
    options?: { value: string; text: string }[];
}

export interface MapDefinition {
    id: MapId;
    name: string;
    controls: MapControl[];
}

export interface MapSettings {
    [key: string]: number | string | boolean;
}

export interface Presets {
    [key: string]: {
        [key: string]: Partial<MapSettings>;
    };
}

export interface GeneratedMaps {
    [key: string]: ImageData | null;
}

export interface WorkerRequest {
    mapId: MapId;
    imageData: ImageData;
    settings: MapSettings;
}

export interface WorkerResponse {
    mapId: MapId;
    generatedMap: ImageData;
}

export interface ViewTransform {
    scale: number;
    offsetX: number;
    offsetY: number;
}
