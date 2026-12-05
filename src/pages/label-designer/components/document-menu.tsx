import React from 'react';
import { Button } from '../ui';
import { Icon, IconText } from './icons';

export type DocumentMenuProps = {
  onUploadJSON: (e: React.ChangeEvent<HTMLInputElement>) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
};

export const DocumentMenu: React.FC<DocumentMenuProps> = ({ onUploadJSON, fileInputRef }) => (
  <>
    <input type="file" ref={fileInputRef} onChange={onUploadJSON} accept=".json" className="hidden" aria-hidden="true" tabIndex={-1} />
    <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} title="Buka file template JSON ke canvas">
      <IconText>
        <Icon name="folder" size={14} />
        <span className="hidden lg:inline">Buka JSON</span>
      </IconText>
    </Button>
  </>
);
