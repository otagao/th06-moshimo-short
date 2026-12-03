import React from 'react';
import {COLOR} from '../theme';

// "[強調]" は黄、"{警告}" は紅で表示する
export const RichText: React.FC<{text: string}> = ({text}) => {
  const parts: React.ReactNode[] = [];
  const re = /\[([^\]]+)\]|\{([^}]+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(<span key={k++}>{text.slice(last, m.index)}</span>);
    parts.push(
      <span key={k++} style={{color: m[1] ? COLOR.emph : COLOR.warn}}>
        {m[1] ?? m[2]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<span key={k++}>{text.slice(last)}</span>);
  return <>{parts}</>;
};
