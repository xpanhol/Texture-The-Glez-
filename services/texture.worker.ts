
export const workerString = `
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    const grayscale = (imageData) => {
        const { data, width, height } = imageData;
        const result = new ImageData(width, height);
        for (let i = 0; i < width * height; i++) {
            const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            result.data[i * 4] = result.data[i * 4 + 1] = result.data[i * 4 + 2] = gray;
            result.data[i * 4 + 3] = 255;
        }
        return result;
    };

    const boxBlur = (imageData, radius) => {
        if (radius <= 0) return grayscale(imageData);
        const { width, height } = imageData;
        const result = new ImageData(width, height);
        const temp = new Float32Array(width * height);
        const src = imageData.data;
        // horizontal pass
        for (let y = 0; y < height; y++) {
            let sum = 0;
            for (let x = 0; x < width; x++) {
                const idx = y * width + x;
                sum += src[idx * 4];
                if (x > radius) sum -= src[(y * width + (x - radius - 1)) * 4];
                temp[idx] = sum / Math.min(radius + 1, x + 1, width - x + radius);
            }
        }
        // vertical pass
        for (let x = 0; x < width; x++) {
            let sum = 0;
            for (let y = 0; y < height; y++) {
                const idx = y * width + x;
                sum += temp[idx];
                if (y > radius) sum -= temp[(y - radius - 1) * width + x];
                const val = sum / Math.min(radius + 1, y + 1, height - y + radius);
                const baseIdx = idx * 4;
                result.data[baseIdx] = result.data[baseIdx + 1] = result.data[baseIdx + 2] = val;
                result.data[baseIdx + 3] = 255;
            }
        }
        return result;
    };

    const blurImageRGB = (imageData, radius) => {
        if (radius <= 0) return imageData;
        const { width, height, data } = imageData;
        const result = new ImageData(width, height);
        const tempR = new Float32Array(width * height);
        const tempG = new Float32Array(width * height);
        const tempB = new Float32Array(width * height);
        // Horizontal pass
        for(let y=0; y<height; y++){
            let sumR = 0, sumG = 0, sumB = 0;
            for(let x=0; x<width; x++){
                const idx = y * width + x;
                const base = idx * 4;
                sumR += data[base];
                sumG += data[base + 1];
                sumB += data[base + 2];
                if(x > radius){
                    const oldBase = (y * width + (x - radius - 1)) * 4;
                    sumR -= data[oldBase];
                    sumG -= data[oldBase + 1];
                    sumB -= data[oldBase + 2];
                }
                const div = Math.min(radius + 1, x + 1, width - x + radius);
                tempR[idx] = sumR / div;
                tempG[idx] = sumG / div;
                tempB[idx] = sumB / div;
            }
        }
        // Vertical pass
        for(let x=0; x<width; x++){
            let sumR = 0, sumG = 0, sumB = 0;
            for(let y=0; y<height; y++){
                const idx = y * width + x;
                sumR += tempR[idx];
                sumG += tempG[idx];
                sumB += tempB[idx];
                if(y > radius){
                    const oldIdx = (y - radius - 1) * width + x;
                    sumR -= tempR[oldIdx];
                    sumG -= tempG[oldIdx];
                    sumB -= tempB[oldIdx];
                }
                const div = Math.min(radius + 1, y + 1, height - y + radius);
                const out = (y * width + x) * 4;
                result.data[out]     = sumR / div;
                result.data[out + 1] = sumG / div;
                result.data[out + 2] = sumB / div;
                result.data[out + 3] = data[out + 3]; // preserve alpha
            }
        }
        return result;
    }
    
    const generateNormal = (imageData, intensity, blur, orientation) => {
        const gray = grayscale(imageData);
        const w = gray.width, h = gray.height;
        const src = gray.data;
        let result = new ImageData(w, h);
        const invertY = (orientation === 'directx');
        for(let y=0; y<h; y++){
            for(let x=0; x<w; x++){
                const xm = (x > 0 ? x - 1 : x);
                const xp = (x < w - 1 ? x + 1 : x);
                const ym = (y > 0 ? y - 1 : y);
                const yp = (y < h - 1 ? y + 1 : y);
                const hL = src[(y * w + xm) * 4];
                const hR = src[(y * w + xp) * 4];
                const hU = src[(ym * w + x) * 4];
                const hD = src[(yp * w + x) * 4];
                let dx = (hR - hL) / 255 * intensity;
                let dy = (hD - hU) / 255 * intensity;
                if(invertY) dy = -dy;
                const nx = -dx, ny = -dy, nz = 1.0;
                const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
                const rn0 = nx / len, rn1 = ny / len, rn2 = nz / len;
                const idx = (y * w + x) * 4;
                result.data[idx]     = (rn0 * 0.5 + 0.5) * 255;
                result.data[idx + 1] = (rn1 * 0.5 + 0.5) * 255;
                result.data[idx + 2] = (rn2 * 0.5 + 0.5) * 255;
                result.data[idx + 3] = 255;
            }
        }
        if(blur > 0){
            return blurImageRGB(result, Math.floor(blur));
        }
        return result;
    };
    
    const generateAO = (imageData, radius, intensity) => {
        const gray = grayscale(imageData);
        const baseBlur = boxBlur(gray, 2);
        const {width: w, height: h} = gray;
        let result = new ImageData(w, h);
        const gd = gray.data;
        const bd = baseBlur.data;
        for(let i=0; i<w*h; i++){
            const g = gd[i*4] / 255;
            const b = bd[i*4] / 255;
            let occlusion = (b - g) * intensity;
            occlusion = clamp(occlusion, 0, 1);
            const aoVal = 1 - occlusion;
            const val = aoVal * 255;
            result.data[i*4] = result.data[i*4+1] = result.data[i*4+2] = val;
            result.data[i*4+3] = 255;
        }
        const rad = Math.max(0, Math.floor(radius));
        if(rad > 0){
            return boxBlur(result, rad);
        }
        return result;
    };
    
    const generateBump = (imageData, intensity, radius, invert) => {
        const gray = grayscale(imageData);
        const blurred = boxBlur(gray, 1);
        const {width, height} = gray;
        let result = new ImageData(width, height);
        const gd = gray.data;
        const bd = blurred.data;
        for(let i=0; i<width * height; i++){
            const g = gd[i * 4] / 255;
            const b = bd[i * 4] / 255;
            let v = 0.5 + (g - b) * intensity;
            v = clamp(v, 0, 1);
            if(invert) v = 1 - v;
            const val = v * 255;
            result.data[i * 4] = result.data[i * 4 + 1] = result.data[i * 4 + 2] = val;
            result.data[i * 4 + 3] = 255;
        }
        if(radius > 0){
            return boxBlur(result, Math.floor(radius));
        }
        return result;
    };

    const generateHeight = (imageData, contrast, invert) => {
        const gray = grayscale(imageData);
        const {width,height} = gray;
        const result = new ImageData(width,height);
        for(let i=0;i<width*height;i++){
            let v = gray.data[i*4] / 255;
            v = (v - 0.5) * contrast + 0.5;
            v = clamp(v,0,1);
            if(invert) v = 1 - v;
            const val = v*255;
            result.data[i*4] = result.data[i*4+1] = result.data[i*4+2] = val;
            result.data[i*4+3] = 255;
        }
        return result;
    };
    
    const generateHeightMap = (imageData, intensity, radius, invert) => {
        const gray = grayscale(imageData);
        const {width, height} = gray;
        const blurRadius = Math.max(1, Math.floor(radius));
        const blurred = boxBlur(gray, blurRadius);
        const result = new ImageData(width, height);
        const intens = Math.max(0, intensity);
        for(let i=0; i<width * height; i++){
            const g = gray.data[i*4] / 255;
            const b = blurred.data[i*4] / 255;
            let h = 0.5 + (g - b) * intens;
            h = clamp(h, 0, 1);
            if(invert) h = 1 - h;
            const val = h * 255;
            result.data[i*4] = result.data[i*4+1] = result.data[i*4+2] = val;
            result.data[i*4+3] = 255;
        }
        return result;
    };
    
    const generateMetallic = (imageData, threshold, invert) => {
        const {width, height, data} = imageData;
        const result = new ImageData(width, height);
        const thr = threshold / 255;
        const colourThresh = 0.1;
        for(let i=0; i<width*height; i++){
            const r = data[i*4] / 255;
            const g = data[i*4+1] / 255;
            const b = data[i*4+2] / 255;
            const lum = 0.299*r + 0.587*g + 0.114*b;
            const colourVar = (Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r)) / 3;
            let v = (lum > thr && colourVar < colourThresh) ? 1 : 0;
            if(invert) v = 1 - v;
            const val = v * 255;
            result.data[i*4] = result.data[i*4+1] = result.data[i*4+2] = val;
            result.data[i*4+3] = 255;
        }
        return result;
    };
    
    const generateAlbedo = (imageData) => {
        return new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height);
    };

    self.onmessage = (e) => {
        const { mapId, imageData, settings } = e.data;
        let generatedMap;
        
        switch (mapId) {
            case 'normal':
                generatedMap = generateNormal(imageData, settings.intensity, settings.blur, settings.orientation);
                break;
            case 'roughness':
                generatedMap = generateHeight(imageData, settings.contrast, settings.invert);
                break;
            case 'bump':
                generatedMap = generateBump(imageData, settings.intensity, settings.radius, settings.invert);
                break;
            case 'height':
                generatedMap = generateHeightMap(imageData, settings.intensity, settings.radius, settings.invert);
                break;
            case 'ao':
                generatedMap = generateAO(imageData, settings.radius, settings.aoIntensity);
                break;
            case 'metallic':
                generatedMap = generateMetallic(imageData, settings.threshold, settings.invert);
                break;
            case 'albedo':
                generatedMap = generateAlbedo(imageData);
                break;
            default:
                generatedMap = new ImageData(imageData.width, imageData.height);
        }
        
        self.postMessage({ mapId, generatedMap });
    };
`;
