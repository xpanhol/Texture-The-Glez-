import React, { useRef, useEffect, useState } from 'react';
import { ViewTransform } from '../types';

interface MapPreviewCardProps {
    map: ImageData | null | undefined;
    mapName: string;
    isLoading: boolean;
    viewTransform: ViewTransform;
    onViewTransformChange: (newTransform: ViewTransform) => void;
    aspectRatio: number;
}

const MapPreviewCard: React.FC<MapPreviewCardProps> = ({ map, mapName, isLoading, viewTransform, onViewTransformChange, aspectRatio }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const canvasWrapperRef = useRef<HTMLDivElement>(null);
    const [imageBitmap, setImageBitmap] = useState<ImageBitmap | null>(null);
    const isDragging = useRef(false);
    const lastMousePos = useRef({ x: 0, y: 0 });

    useEffect(() => {
        let isCancelled = false;
        if (map) {
            createImageBitmap(map).then(bitmap => {
                if (!isCancelled) {
                    setImageBitmap(bitmap);
                }
            });
        } else {
            setImageBitmap(null);
        }
        return () => {
            isCancelled = true;
            if (imageBitmap) {
                imageBitmap.close();
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map]);
    
    useEffect(() => {
        const canvas = canvasRef.current;
        const wrapper = canvasWrapperRef.current;
        if (!canvas || !wrapper) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const draw = () => {
            const { width, height } = wrapper.getBoundingClientRect();
            if (width === 0 || height === 0) return;

            canvas.width = width;
            canvas.height = height;
            
            ctx.fillStyle = '#141414';
            ctx.fillRect(0, 0, width, height);
            
            if (imageBitmap) {
                const canvasAspect = width / height;
                const imageAspect = imageBitmap.width / imageBitmap.height;

                let baseWidth, baseHeight, baseX, baseY;

                if (imageAspect > canvasAspect) {
                    baseWidth = width;
                    baseHeight = width / imageAspect;
                    baseX = 0;
                    baseY = (height - baseHeight) / 2;
                } else {
                    baseWidth = height * imageAspect;
                    baseHeight = height;
                    baseX = (width - baseWidth) / 2;
                    baseY = 0;
                }

                ctx.save();
                ctx.translate(viewTransform.offsetX, viewTransform.offsetY);
                ctx.scale(viewTransform.scale, viewTransform.scale);
                ctx.drawImage(imageBitmap, baseX, baseY, baseWidth, baseHeight);
                ctx.restore();
            }
        };

        const resizeObserver = new ResizeObserver(draw);
        resizeObserver.observe(wrapper);
        
        draw();

        return () => resizeObserver.disconnect();
    }, [imageBitmap, viewTransform]);

    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
        e.preventDefault();
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const zoomIntensity = 0.1;
        const direction = e.deltaY > 0 ? -1 : 1;

        const { scale, offsetX, offsetY } = viewTransform;

        const newScale = Math.max(0.1, Math.min(10, scale + direction * zoomIntensity * scale));
        
        const worldX = (mouseX - offsetX) / scale;
        const worldY = (mouseY - offsetY) / scale;
        
        const newOffsetX = mouseX - worldX * newScale;
        const newOffsetY = mouseY - worldY * newScale;

        onViewTransformChange({
            scale: newScale,
            offsetX: newOffsetX,
            offsetY: newOffsetY,
        });
    };
    
    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        isDragging.current = true;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.style.cursor = 'grabbing';
    };
    
    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isDragging.current) return;
        
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        
        onViewTransformChange({
            ...viewTransform,
            offsetX: viewTransform.offsetX + dx,
            offsetY: viewTransform.offsetY + dy,
        });
    };
    
    const handleMouseUpOrLeave = (e: React.MouseEvent<HTMLDivElement>) => {
        isDragging.current = false;
        e.currentTarget.style.cursor = 'grab';
    };

    const handleDoubleClick = () => {
        onViewTransformChange({ scale: 1, offsetX: 0, offsetY: 0 });
    };

    return (
        <div className="flex flex-col bg-card-bg rounded-lg border border-card-border overflow-hidden h-full">
            <h3 className="text-md font-semibold text-text-secondary p-2 bg-card-border/50 text-center">{mapName}</h3>
            <div 
                ref={canvasWrapperRef}
                className="flex-grow w-full relative bg-black cursor-grab overflow-hidden"
                style={{ aspectRatio: `${aspectRatio}` }}
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUpOrLeave}
                onMouseLeave={handleMouseUpOrLeave}
                onDoubleClick={handleDoubleClick}
            >
                <canvas
                    ref={canvasRef}
                    className="absolute top-0 left-0 w-full h-full"
                />
                {isLoading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
                    </div>
                )}
                 {!map && !isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center text-text-secondary text-sm pointer-events-none">
                        <p>Waiting for image...</p>
                    </div>
                 )}
            </div>
        </div>
    );
};

export default MapPreviewCard;