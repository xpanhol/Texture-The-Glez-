import React from 'react';
import { MapDefinition, Presets, MapId } from './types';

export const MAP_DEFINITIONS: MapDefinition[] = [
    {
        id: 'albedo', name: 'Albedo',
        controls:[]
    },
    {
        id: 'normal', name: 'Normal',
        controls:[
            { label:'Intensity', id:'intensity', type:'range', min:0, max:5, step:0.1 },
            { label:'Blur', id:'blur', type:'range', min:0, max:10, step:1 },
            { label:'Orientation', id:'orientation', type:'select', options:[{ value:'opengl', text:'OpenGL' }, { value:'directx', text:'DirectX' }] }
        ],
    },
    {
        id: 'roughness', name: 'Roughness',
        controls:[
            { label:'Contrast', id:'contrast', type:'range', min:0.1, max:3, step:0.1 },
            { label:'Invert', id:'invert', type:'checkbox' }
        ],
    },
    {
        id: 'bump', name: 'Bump',
        controls:[
            { label:'Intensity', id:'intensity', type:'range', min:0.1, max:5, step:0.1 },
            { label:'Radius', id:'radius', type:'range', min:0, max:10, step:1 },
            { label:'Invert', id:'invert', type:'checkbox' }
        ],
    },
    {
        id: 'height', name: 'Height',
        controls:[
            { label:'Intensity', id:'intensity', type:'range', min:0.1, max:5, step:0.1 },
            { label:'Radius', id:'radius', type:'range', min:0, max:10, step:1 },
            { label:'Invert', id:'invert', type:'checkbox' }
        ],
    },
    {
        id: 'ao', name: 'AO',
        controls:[
            { label:'AO Intensity', id:'aoIntensity', type:'range', min:0, max:5, step:0.1 },
            { label:'Radius', id:'radius', type:'range', min:0, max:30, step:1 }
        ],
    },
    {
        id: 'metallic', name: 'Metallic',
        controls:[
            { label:'Threshold', id:'threshold', type:'range', min:0, max:255, step:1 },
            { label:'Invert', id:'invert', type:'checkbox' }
        ],
    }
];

export const PRESETS: Presets = {
    normal: {
        default: { intensity: 1, blur: 0, orientation: 'directx' },
        smooth: { intensity: 0.5, blur: 2, orientation: 'directx' },
        detailed: { intensity: 2, blur: 0, orientation: 'directx' }
    },
    roughness: {
        default: { contrast: 1, invert: false },
        smooth: { contrast: 0.7, invert: false },
        detailed: { contrast: 1.5, invert: false }
    },
    height: {
        default: { intensity: 1, radius: 2, invert: false },
        smooth: { intensity: 0.5, radius: 4, invert: false },
        detailed: { intensity: 2, radius: 1, invert: false }
    },
    bump: {
        default: { intensity: 1, radius: 2, invert: false },
        smooth: { intensity: 0.5, radius: 4, invert: false },
        detailed: { intensity: 2, radius: 1, invert: false }
    },
    ao: {
        default: { radius: 5, aoIntensity: 1 },
        smooth: { radius: 10, aoIntensity: 0.7 },
        detailed: { radius: 3, aoIntensity: 2 }
    },
    metallic: {
        default: { threshold: 128, invert: false },
        smooth: { threshold: 80, invert: false },
        detailed: { threshold: 160, invert: false }
    },
    albedo: {
        default: {},
        smooth: {},
        detailed: {}
    }
};

export const INITIAL_SETTINGS = MAP_DEFINITIONS.reduce((acc, map) => {
    acc[map.id] = PRESETS[map.id].default;
    return acc;
}, {} as { [key in MapId]: any });


export const ICONS: { [key: string]: React.FC<React.SVGProps<SVGSVGElement>> } = {
  upload: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  sphere: (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
    </svg>
  ),
  cube: (props) => (
     <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    </svg>
  ),
  plane: (props) => (
     <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 21h20L12 3 2 21Z" />
      <path d="M12 3v18" />
    </svg>
  ),
};