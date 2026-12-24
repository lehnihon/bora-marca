import { cleanup } from '@testing-library/react';
import { toast } from '../lib/toast';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  toast.clear();
});
