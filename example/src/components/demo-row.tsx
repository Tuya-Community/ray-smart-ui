import React from 'react';
import { View } from '@ray-js/ray';
import './demo-row.less';

interface DemoRowProps {
  children: React.ReactNode;
  className?: string;
  align?: 'center' | 'baseline' | 'flex-start';
}

export function DemoRow({ children, className, align = 'center' }: DemoRowProps) {
  return (
    <View
      className={className}
      style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: align }}
    >
      {children}
    </View>
  );
}
