import React from 'react';
import {S01Hook} from './S01Hook';
import {S02Map} from './S02Map';
import {S03Origin} from './S03Origin';
import {S04Card, S06Card, S08Card, S10Card, S12Card} from './TimeCards';
import {S05Sun} from './S05Sun';
import {S07Village} from './S07Village';
import {S09Crops} from './S09Crops';
import {S11Lake} from './S11Lake';
import {S13Sky} from './S13Sky';
import {S14Twist} from './S14Twist';
import {S15Shrine} from './S15Shrine';
import {S16Transition} from './S16Transition';

// script.json のシーンIDと実装の対応（AI検証パートの順番どおり）
export const AI_SCENES: {id: string; component: React.FC}[] = [
  {id: 'S01_hook', component: S01Hook},
  {id: 'S02_map', component: S02Map},
  {id: 'S03_origin', component: S03Origin},
  {id: 'S04_1h_card', component: S04Card},
  {id: 'S05_1h_sun', component: S05Sun},
  {id: 'S06_6h_card', component: S06Card},
  {id: 'S07_6h_village', component: S07Village},
  {id: 'S08_1d_card', component: S08Card},
  {id: 'S09_1d_crops', component: S09Crops},
  {id: 'S10_3d_card', component: S10Card},
  {id: 'S11_3d_lake', component: S11Lake},
  {id: 'S12_1w_card', component: S12Card},
  {id: 'S13_1w_sky', component: S13Sky},
  {id: 'S14_twist', component: S14Twist},
  {id: 'S15_shrine', component: S15Shrine},
  {id: 'S16_transition', component: S16Transition},
];
