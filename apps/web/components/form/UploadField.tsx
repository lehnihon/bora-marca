'use client';

import type { MediaPurpose } from '@bora-marca/contracts';
import { useBitField } from '@lehnihon/bit-form/react';
import { useState } from 'react';

import { describeApiError } from '../../lib/api/errors';
import { uploadMedia } from '../../lib/api/media';
import { FieldShell } from './FieldShell';
import { fieldId } from './form-context';

export interface UploadFieldProps {
  readonly name: string;
  readonly label: string;
  readonly description: string;
  readonly accept: string;
  readonly purpose: MediaPurpose;
  readonly contextId: string;
}

/** Envia o arquivo ao escolher; o campo guarda só o id da mídia. */
export function UploadField(props: UploadFieldProps) {
  const { name, label, description, accept, purpose, contextId } = props;
  const field = useBitField(name);
  const [status, setStatus] = useState('');

  async function select(file: File | undefined) {
    field.setValue('');
    if (!file) {
      setStatus('');
      return;
    }
    setStatus('Enviando arquivo…');
    try {
      field.setValue(await uploadMedia(file, { purpose, contextId }));
      setStatus('Arquivo enviado.');
    } catch (error) {
      setStatus(describeApiError(error));
    }
    field.setBlur();
  }

  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      error={field.meta.error}
      touched={field.meta.touched}
    >
      <input
        id={fieldId(name)}
        type="file"
        aria-label={label}
        accept={accept}
        onChange={(event) => void select(event.target.files?.[0])}
        className="min-h-11 w-full text-ink"
      />
      <p role="status" className="text-sm text-ink-secondary">
        {status}
      </p>
    </FieldShell>
  );
}
