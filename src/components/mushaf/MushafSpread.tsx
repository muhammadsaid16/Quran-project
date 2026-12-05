'use client';

import React from 'react';
import { useSessionStore } from '@/stores/session-store';
import { MedinaPage } from './MedinaPage';

interface MushafSpreadProps {
  isRecallModeActive?: boolean;
}

/** The current page replaces the previous page immediately, without swipe navigation. */
export const MushafSpread: React.FC<MushafSpreadProps> = ({ isRecallModeActive = false }) => {
  const currentPage = useSessionStore((state) => state.currentPage);

  return (
    <div data-testid="mushaf-spread" className="mushaf-spread relative w-full touch-pan-y select-none">
      <MedinaPage pageNumber={currentPage} isRecallModeActive={isRecallModeActive} />
    </div>
  );
};
