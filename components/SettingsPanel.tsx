import React, { useState, useEffect } from 'react';
import { MAP_DEFINITIONS, PRESETS } from '../constants';
import { MapDefinition, MapId, MapSettings } from '../types';

interface SettingsPanelProps {
    onFileChange: (file: File) => void;
    settings: { [key in MapId]: MapSettings };
    onSettingsChange: (mapId: MapId, newSettings: MapSettings) => void;
    onDownloadAll: () => void;
    isImageLoaded: boolean;
    onClearImage: () => void;
}

const FileUploader: React.FC<{ onFileChange: (file: File) => void }> = ({ onFileChange }) => {
    const [dragging, setDragging] = useState(false);

    const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(true);
    };
    const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
    };
    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };
    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFileChange(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            onFileChange(e.target.files[0]);
        }
    };

    return (
        <div className="mb-6">
            <label
                htmlFor="file-upload"
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center w-full h-32 px-4 transition bg-transparent border-2 border-dashed rounded-md appearance-none cursor-pointer hover:border-accent-dark focus:outline-none ${dragging ? 'border-accent' : 'border-card-border'}`}
            >
                <span className="flex items-center space-x-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                    <span className="font-medium text-text-secondary">Drag & drop or <span className="text-accent">browse</span></span>
                </span>
                <input id="file-upload" type="file" className="hidden" accept="image/*" onChange={handleFileSelect} />
            </label>
        </div>
    );
};

// A custom hook for debouncing a value
const useDebounce = <T,>(value: T, delay: number): T => {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
};

const MapControls: React.FC<{
    mapDef: MapDefinition;
    settings: MapSettings;
    onSettingsChange: (mapId: MapId, newSettings: MapSettings) => void;
}> = ({ mapDef, settings, onSettingsChange }) => {
    const [internalSettings, setInternalSettings] = useState(settings);
    const debouncedSettings = useDebounce(internalSettings, 200);

    useEffect(() => {
        onSettingsChange(mapDef.id, debouncedSettings);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSettings]);
    
    useEffect(() => {
        setInternalSettings(settings);
    }, [settings]);

    const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const presetName = e.target.value;
        const preset = PRESETS[mapDef.id]?.[presetName];
        if (preset) {
            setInternalSettings(prev => ({ ...prev, ...preset }));
        }
    };
    
    const handleControlChange = (id: string, value: string | number | boolean) => {
        setInternalSettings(prev => ({ ...prev, [id]: value }));
    };

    return (
        <div className="mb-6">
            <h3 className="text-md font-semibold mb-3 text-text-secondary border-b border-card-border pb-1">{mapDef.name} Settings</h3>
            {mapDef.controls.length > 0 && (
                 <div className="mb-4">
                    <label className="block text-sm font-medium text-text-secondary mb-1">Preset</label>
                    <select onChange={handlePresetChange} className="w-full p-2 bg-card-border rounded-md focus:outline-none focus:ring-2 focus:ring-accent">
                        <option value="default">Default</option>
                        <option value="smooth">Smooth</option>
                        <option value="detailed">Detailed</option>
                    </select>
                </div>
            )}
            {mapDef.controls.map(control => (
                <div key={control.id} className="mb-4">
                    <label className="block text-sm font-medium text-text-secondary mb-1">{control.label}</label>
                    {control.type === 'range' && (
                        <input
                            type="range"
                            min={control.min}
                            max={control.max}
                            step={control.step}
                            value={Number(internalSettings[control.id] ?? 0)}
                            onChange={(e) => handleControlChange(String(control.id), parseFloat(e.target.value))}
                            className="w-full h-2 bg-card-border rounded-lg appearance-none cursor-pointer accent-accent"
                        />
                    )}
                    {control.type === 'checkbox' && (
                       <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={!!internalSettings[control.id]} onChange={(e) => handleControlChange(String(control.id), e.target.checked)} className="sr-only peer" />
                            <div className="w-11 h-6 bg-card-border peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent-dark rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
                       </label>
                    )}
                    {control.type === 'select' && (
                        <select
                            value={String(internalSettings[control.id] ?? '')}
                            onChange={(e) => handleControlChange(String(control.id), e.target.value)}
                            className="w-full p-2 bg-card-border rounded-md focus:outline-none focus:ring-2 focus:ring-accent"
                        >
                            {control.options?.map(opt => <option key={opt.value} value={opt.value}>{opt.text}</option>)}
                        </select>
                    )}
                </div>
            ))}
        </div>
    )
}


const SettingsPanel: React.FC<SettingsPanelProps> = ({
    onFileChange,
    settings,
    onSettingsChange,
    onDownloadAll,
    isImageLoaded,
    onClearImage,
}) => {
    return (
        <div className="flex flex-col h-full">
            <FileUploader onFileChange={onFileChange} />
            
            <div className="flex-grow overflow-y-auto pr-2 -mr-4">
                 {MAP_DEFINITIONS.filter(m => m.id !== 'albedo').map(mapDef => (
                    <MapControls
                        key={mapDef.id}
                        mapDef={mapDef}
                        settings={settings[mapDef.id]}
                        onSettingsChange={onSettingsChange}
                    />
                 ))}
            </div>
            
            <div className="mt-auto pt-4 border-t border-card-border">
                {isImageLoaded && (
                    <button
                        onClick={onClearImage}
                        className="w-full px-4 py-2 mb-2 font-bold text-text bg-card-border rounded-md hover:bg-red-800/50 transition"
                    >
                        Clear Image
                    </button>
                )}
                <button 
                    onClick={onDownloadAll} 
                    disabled={!isImageLoaded}
                    className="w-full px-4 py-2 font-bold text-bg bg-accent rounded-md hover:bg-accent-dark disabled:bg-accent-dark disabled:cursor-not-allowed transition"
                >
                    Download All Maps (.zip)
                </button>
            </div>
        </div>
    );
};

export default SettingsPanel;