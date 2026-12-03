import React from 'react';
import {TimeCard} from '../components/TimeCard';
import {getScene} from '../data/script';

const make = (id: string, heavy = false): React.FC => {
  const C: React.FC = () => <TimeCard text={getScene(id).timecard as string} heavy={heavy} />;
  C.displayName = id;
  return C;
};
export const S04Card = make('S04_1h_card');
export const S06Card = make('S06_6h_card');
export const S08Card = make('S08_1d_card');
export const S10Card = make('S10_3d_card');
export const S12Card = make('S12_1w_card', true);
