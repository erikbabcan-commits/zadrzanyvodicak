import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FirebaseService } from '../core/firebase.service';
import { DOCUMENT_TEMPLATES, DocumentTemplateId } from '../core/legal-data';
import { DocumentsPage } from './documents';

const firebaseStub = {
  authReady: signal(false),
  authLoading: signal(false),
  currentUser: signal(null),
  isAuthenticated: signal(false),
  authError: signal(null),
  syncError: signal(null),
};

const memoryStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

describe('DocumentsPage validation and template rendering', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: FirebaseService, useValue: firebaseStub },
      ],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports validation issues for missing fields, invalid birth date, and bad e-mail', () => {
    const page = TestBed.createComponent(DocumentsPage).componentInstance;
    page.docForm.patchValue({
      fullName: '',
      birthDate: '31.02.1995',
      address: '',
      authorityName: '',
      caseNumber: '',
      customArguments: '',
      email: 'not-an-email',
    });
    page.syncFormSignal();
    const issueIds = page.validationIssues().map((i) => i.id);
    expect(issueIds).toContain('birth-date');
    expect(issueIds).toContain('full-name');
    expect(issueIds).toContain('address');
    expect(issueIds).toContain('authority-name');
    expect(issueIds).toContain('case-number');
    expect(issueIds).toContain('custom-args');
    expect(issueIds).toContain('email');
  });

  it('renders body text for all four templates and keeps pure template price', () => {
    const page = TestBed.createComponent(DocumentsPage).componentInstance;
    page.docForm.patchValue({
      fullName: 'Ján Test',
      birthDate: '15.04.1990',
      address: 'Hlavná 1, 974 01 Banská Bystrica',
      authorityName: 'ODI Banská Bystrica',
      caseNumber: 'ORPZ-BB-2026/001',
      licenseNumber: 'BB 123456',
      retentionDate: '2026-12-01',
      customArguments: 'Konkrétny opis situácie.',
    });
    page.syncFormSignal();

    const expectedSnippets: Record<DocumentTemplateId, string> = {
      return_unpaid_fine_71: '§ 71 ods. 1',
      return_after_ban_70: 'žiadam o vrátenie zadržaného vodičského preukazu',
      waiver_half_ban_14: 'upustiť od výkonu zvyšku zákazu činnosti',
      appeal_retention_decision_70: 'O D V O L A N I E',
    };

    for (const tpl of DOCUMENT_TEMPLATES) {
      page.selectTemplate(tpl.id);
      expect(page.renderedDocumentBody()).toContain(expectedSnippets[tpl.id]);
      expect(page.renderedDocumentBody()).toContain('Konkrétny opis situácie.');
      expect(page.totalPriceEur()).toBe(tpl.priceEur);

      page.toggleLawyerReview();
      expect(page.totalPriceEur()).toBe(tpl.priceEur);
    }
  });
});
