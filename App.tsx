import React, { useState, useCallback, useEffect, useRef } from 'react';
import SettingsPanel from './components/SettingsPanel';
import MapPreviewCard from './components/Preview2D';
import { MAP_DEFINITIONS, INITIAL_SETTINGS } from './constants';
import { MapId, MapSettings, GeneratedMaps, WorkerRequest, WorkerResponse, ViewTransform } from './types';
import { workerString } from './services/texture.worker';
import { createZip } from './services/zip.service';

const App: React.FC = () => {
    const [baseImage, setBaseImage] = useState<HTMLImageElement | null>(null);
    const [generatedMaps, setGeneratedMaps] = useState<GeneratedMaps>({});
    const [settings, setSettings] = useState<{ [key in MapId]: MapSettings }>({ ...INITIAL_SETTINGS });
    const [isLoading, setIsLoading] = useState<{[key:string]: boolean}>({});
    const [viewTransform, setViewTransform] = useState<ViewTransform>({ scale: 1, offsetX: 0, offsetY: 0 });
    const [aspectRatio, setAspectRatio] = useState<number>(1);

    const workerRef = useRef<Worker | null>(null);

    useEffect(() => {
        const blob = new Blob([workerString], { type: 'application/javascript' });
        const worker = new Worker(URL.createObjectURL(blob));
        workerRef.current = worker;

        worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
            const { mapId, generatedMap } = e.data;
            setGeneratedMaps(prev => ({ ...prev, [mapId]: generatedMap }));
            setIsLoading(prev => ({...prev, [mapId]: false}));
        };

        return () => {
            worker.terminate();
        };
    }, []);

    const generateMap = useCallback((mapId: MapId, currentSettings: MapSettings, sourceImage: HTMLImageElement) => {
        if (!workerRef.current || !sourceImage) return;
        setIsLoading(prev => ({...prev, [mapId]: true}));

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = sourceImage.width;
        canvas.height = sourceImage.height;
        ctx.drawImage(sourceImage, 0, 0);
        const imageData = ctx.getImageData(0, 0, sourceImage.width, sourceImage.height);

        const request: WorkerRequest = { mapId, imageData, settings: currentSettings };
        workerRef.current.postMessage(request);
    }, []);

    const handleFileChange = (file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                setBaseImage(img);
                setAspectRatio(img.width / img.height);
                setViewTransform({ scale: 1, offsetX: 0, offsetY: 0 }); // Reset zoom/pan
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = img.width;
                tempCanvas.height = img.height;
                const tempCtx = tempCanvas.getContext('2d');
                if(tempCtx){
                    tempCtx.drawImage(img, 0, 0);
                    const imageData = tempCtx.getImageData(0,0,img.width, img.height);
                    setGeneratedMaps({ albedo: imageData });
                }
                
                MAP_DEFINITIONS.forEach(def => {
                    if (def.id !== 'albedo') {
                        generateMap(def.id, settings[def.id], img);
                    }
                });
            };
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleClearImage = () => {
        setBaseImage(null);
        setGeneratedMaps({});
        setIsLoading({});
        setViewTransform({ scale: 1, offsetX: 0, offsetY: 0 });
        setAspectRatio(1);
    };

    const handleSettingsChange = (mapId: MapId, newSettings: MapSettings) => {
        const updatedSettings = { ...settings, [mapId]: newSettings };
        setSettings(updatedSettings);
        if (baseImage) {
            generateMap(mapId, newSettings, baseImage);
        }
    };
    
    const handleViewTransformChange = (newTransform: ViewTransform) => {
        setViewTransform(newTransform);
    };
    
    const handleDownloadAll = async () => {
        if (!baseImage) return;

        const files: { [key: string]: Uint8Array } = {};
        const canvas = document.createElement('canvas');
        canvas.width = baseImage.width;
        canvas.height = baseImage.height;
        const ctx = canvas.getContext('2d');
        if(!ctx) return;

        const promises = Object.entries(generatedMaps).map(([mapId, imageData]) => {
            if (!imageData) return Promise.resolve();
            return new Promise<void>(resolve => {
                ctx.putImageData(imageData, 0, 0);
                canvas.toBlob(blob => {
                    if (blob) {
                        const reader = new FileReader();
                        reader.onload = () => {
                            files[`${mapId}.png`] = new Uint8Array(reader.result as ArrayBuffer);
                            resolve();
                        };
                        reader.readAsArrayBuffer(blob);
                    } else {
                        resolve();
                    }
                }, 'image/png');
            });
        });
        
        await Promise.all(promises);
        const zipBlob = await createZip(files);
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'textures.zip';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="flex flex-col h-screen bg-bg text-text font-sans">
            <header className="flex-shrink-0 bg-card-bg border-b border-card-border p-2 text-center">
                <h1 className="text-xl font-bold text-accent">PBR Texture Map Generator</h1>
            </header>
            <main className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-hidden">
                <div className="lg:col-span-3 overflow-y-auto bg-card-bg rounded-lg border border-card-border p-4">
                    <SettingsPanel
                        onFileChange={handleFileChange}
                        settings={settings}
                        onSettingsChange={handleSettingsChange}
                        onDownloadAll={handleDownloadAll}
                        isImageLoaded={!!baseImage}
                        onClearImage={handleClearImage}
                    />
                </div>
                <div className="lg:col-span-9 overflow-hidden">
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 h-full">
                        {MAP_DEFINITIONS.map(mapDef => (
                            <MapPreviewCard
                                key={mapDef.id}
                                map={generatedMaps[mapDef.id]}
                                mapName={mapDef.name}
                                isLoading={!!isLoading[mapDef.id]}
                                viewTransform={viewTransform}
                                onViewTransformChange={handleViewTransformChange}
                                aspectRatio={aspectRatio}
                            />
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;