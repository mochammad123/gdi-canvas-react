import React from 'react';
import { LabelElement } from '../../types';
import { IconButton } from '../../ui';
import { Icon } from '../icons';

interface PropertyFooterProps {
  element: LabelElement;
  selectedCount: number;
  onDelete: () => void;
  onToggleLock?: () => void;
  onDuplicate?: () => void;
}

export const PropertyFooter: React.FC<PropertyFooterProps> = ({ element, selectedCount, onDelete, onToggleLock, onDuplicate }) => {
  const deleteDisabled = Boolean(element.locked) && selectedCount === 1;

  return (
    <div className="flex h-11 w-full shrink-0 items-center gap-1 border-t border-ink-200 bg-ink-0 px-3">
      {onDuplicate && (
        <IconButton size="sm" label="Duplikat elemen" onClick={onDuplicate}>
          <Icon name="copy" size={13} />
        </IconButton>
      )}
      <IconButton
        size="sm"
        tone="danger"
        label={selectedCount > 1 ? `Hapus ${selectedCount} elemen` : 'Hapus elemen'}
        title={deleteDisabled ? 'Elemen terkunci - buka kunci dulu' : 'Hapus elemen'}
        onClick={onDelete}
        disabled={deleteDisabled}
      >
        <Icon name="trash" size={13} />
      </IconButton>
      {onToggleLock && (
        <IconButton
          size="sm"
          label={element.locked ? 'Buka kunci elemen' : 'Kunci elemen'}
          title={element.locked ? 'Buka kunci' : 'Kunci'}
          active={Boolean(element.locked)}
          onClick={onToggleLock}
        >
          <Icon name="lock" size={13} />
        </IconButton>
      )}
      <div className="min-w-0 flex-1" />
      <span className="shrink-0 font-num text-[10px] leading-none text-ink-400">Ctrl+D · duplikat</span>
    </div>
  );
};
