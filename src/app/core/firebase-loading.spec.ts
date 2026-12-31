import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FirebaseService } from './firebase.service';

const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

describe('loading of Firebase', () => {
  let load: ReturnType<typeof vi.spyOn>;
  const visit = async (databases: () => Promise<{ name: string }[]>) => {
    vi.stubGlobal('indexedDB', { databases });
    const service = TestBed.inject(FirebaseService);
    await settle();
    return service;
  };

  beforeEach(() => {
    load = vi.spyOn(FirebaseService.prototype, 'load').mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('waits for the first touch of a new visitor and then loads once', async () => {
    const service = await visit(async () => []);
    expect(load).not.toHaveBeenCalled();
    expect(service.authReady()).toBe(false);
    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('keydown'));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('restores the sign-in of a returning visitor without any touch', async () => {
    await visit(async () => [{ name: 'firebaseLocalStorageDb' }]);
    expect(load).toHaveBeenCalled();
  });

  it('loads when the browser cannot tell whether somebody is signed in', async () => {
    await visit(async () => Promise.reject(new Error('unsupported')));
    expect(load).toHaveBeenCalled();
  });

  it('reports a failed sign-in instead of staying silent when Firebase cannot be loaded', async () => {
    const service = await visit(async () => []);
    expect(await service.signInWithGoogle()).toBeNull();
    expect(load).toHaveBeenCalled();
    expect(service.authError()).toContain('nepodarilo');
    expect(service.authLoading()).toBe(false);
  });
});
