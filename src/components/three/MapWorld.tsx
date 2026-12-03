import React from 'react';
import {Mansion, Paddies, Shrine, Terrain, Trees, Village, Water} from './World';

// 地図全体（地形・湖・木・洋館・神社・人里）
export const MapWorld: React.FC<{p: number; lanternsOn?: number; shrineLight?: number; mansionLit?: number; clockAngle?: number}> = ({p, lanternsOn = 0, shrineLight = 0, mansionLit, clockAngle}) => (
  <>
    <Terrain p={p} />
    <Water p={p} />
    <Paddies p={p} />
    <Trees p={p} />
    <Mansion lit={mansionLit} clockAngle={clockAngle} />
    <Shrine light={shrineLight} />
    <Village p={p} lanternsOn={lanternsOn} />
  </>
);
