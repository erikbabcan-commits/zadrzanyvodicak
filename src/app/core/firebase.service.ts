import { computed, DestroyRef, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import type { DocumentReference, Firestore, Unsubscribe } from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';
import {
  DriverCaseState,
  InquiryStatus,
  PartnerInquiry,
  SavedDocument,
  ServiceOrderStatus,
  ServicePackageOrder,
} from './legal-data';

type FirebaseSdk = typeof import('./firebase-sdk');

/** Meno databázy, do ktorej Firebase ukladá prihlásenie v prehliadači. */
const AUTH_DATABASE = 'firebaseLocalStorageDb';
/** Prvý dotyk stránky. Knižnica sa vtedy stiahne, aby bola pripravená skôr než klik na prihlásenie. */
const FIRST_TOUCH_EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'focusin', 'scroll'] as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

/** Chyba databázy bez pôvodného textu, ktorý môže obsahovať identifikátory. */
export class CloudError extends Error {
  constructor(readonly code: string) {
    super(`Operácia s databázou sa nepodarila (${code}).`);
    this.name = 'CloudError';
  }
}

/** Kódy, pri ktorých ide o spojenie alebo dočasnú nedostupnosť a pomôže ďalší pokus. */
const OUTAGE_CODES = new Set(['unavailable', 'deadline-exceeded', 'resource-exhausted', 'aborted', 'internal', 'cancelled', 'unknown']);
const OUTAGE_MESSAGE = 'Účet je teraz nedostupný. Údaje máte v zariadení, skúsime to znova.';
const ADMIN_MESSAGE = 'Údaje sa nepodarilo načítať alebo uložiť. Obnovte stránku a skúste to znova.';

const BOOTSTRAPPED_ADMIN_EMAIL = 'erikbabcan@gmail.com';

@Injectable({
  providedIn: 'root',
})
export class FirebaseService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  /** Knižnica Firebase. Kým nie je stiahnutá, `auth` aj `db` sú prázdne. */
  private sdk!: FirebaseSdk;
  private loading: Promise<void> | null = null;
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Firestore | null = null;

  readonly currentUser = signal<User | null>(null);
  readonly authReady = signal<boolean>(false);
  readonly authLoading = signal<boolean>(false);
  readonly authError = signal<string | null>(null);
  readonly syncError = signal<string | null>(null);

  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => {
    const user = this.currentUser();
    return Boolean(user && user.email === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified);
  });

  constructor() {
    if (this.isBrowser) {
      this.scheduleLoad();
    } else {
      this.authReady.set(true);
    }
  }

  /**
   * Firebase je najväčšia časť webu, preto nebrzdí prvé vykreslenie. Kto tu už bol, môže byť prihlásený,
   * tomu sa načíta hneď po načítaní stránky. Ostatným pri prvom pohybe, dotyku alebo klávese.
   */
  private scheduleLoad(): void {
    const start = () => {
      for (const name of FIRST_TOUCH_EVENTS) window.removeEventListener(name, start);
      void this.load();
    };
    for (const name of FIRST_TOUCH_EVENTS) window.addEventListener(name, start, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      for (const name of FIRST_TOUCH_EVENTS) window.removeEventListener(name, start);
    });

    const whenIdle = () => ('requestIdleCallback' in window ? window.requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 200));
    void this.mayBeSignedIn().then((maybe) => {
      if (!maybe) return;
      if (document.readyState === 'complete') whenIdle();
      else window.addEventListener('load', whenIdle, { once: true });
    });
  }

  private async mayBeSignedIn(): Promise<boolean> {
    try {
      return (await indexedDB.databases()).some((database) => database.name === AUTH_DATABASE);
    } catch {
      // Starší prehliadač zoznam nevie dať. Radšej načítať zbytočne než prehliadnuť prihlásenie.
      return true;
    }
  }

  /** Stiahne a spustí Firebase. Opakované volania čakajú na to isté stiahnutie, po výpadku sa skúsi znova. */
  load(): Promise<void> {
    if (!this.isBrowser) return Promise.resolve();
    return (this.loading ??= import('./firebase-sdk').then(
      (sdk) => {
        this.sdk = sdk;
        this.initializeFirebase();
      },
      () => {
        this.loading = null;
        this.authReady.set(true);
        window.addEventListener('online', () => void this.load(), { once: true });
      },
    ));
  }

  private initializeFirebase(): void {
    const { getApps, initializeApp, getFirestore, getAuth, onAuthStateChanged } = this.sdk;
    try {
      this.app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
      this.db = getFirestore(this.app, firebaseConfig.firestoreDatabaseId);
      this.auth = getAuth(this.app);

      onAuthStateChanged(this.auth, (user) => {
        this.currentUser.set(user);
        this.authReady.set(true);
      });
    } catch (error) {
      this.authReady.set(true);
      this.syncError.set(
        error instanceof Error ? error.message : 'Nepodarilo sa inicializovať Firebase pripojenie.'
      );
    }
  }

  /** Do konzoly ide iba kód, operácia a kolekcia. E-mail ani identifikátory tam nepatria. */
  private reportError(error: unknown, operationType: OperationType, path: string | null): CloudError {
    const code = (error as { code?: unknown } | null)?.code;
    const result = new CloudError(typeof code === 'string' ? code : 'unknown');
    const collections = path?.split('/').filter((_, index) => index % 2 === 0).join('/') ?? '';
    console.error(`Firestore ${operationType} ${collections}: ${result.code}`);
    this.syncError.set(
      OUTAGE_CODES.has(result.code)
        ? OUTAGE_MESSAGE
        : 'Údaje sa nepodarilo uložiť do vášho účtu. V zariadení ich stále máte.'
    );
    return result;
  }

  handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
    throw this.reportError(error, operationType, path);
  }

  clearErrors(): void {
    this.authError.set(null);
    this.syncError.set(null);
  }

  async signInWithGoogle(): Promise<User | null> {
    if (!this.auth) {
      this.authLoading.set(true);
      await this.load();
      this.authLoading.set(false);
    }
    if (!this.auth) {
      this.authError.set('Prihlásenie cez Google sa nepodarilo. Skúste to prosím znova.');
      return null;
    }
    this.authLoading.set(true);
    this.authError.set(null);
    try {
      const { GoogleAuthProvider, signInWithPopup } = this.sdk;
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(this.auth, provider);
      this.currentUser.set(result.user);
      return result.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        this.authError.set('Prihlasovacie okno Google bolo zatvorené pred dokončením.');
      } else if (msg.includes('popup-blocked')) {
        this.authError.set('Prehliadač zablokoval vyskakovacie okno Google prihlásenia. Povoľte prosím okná pre túto stránku.');
      } else if (msg.includes('unauthorized-domain')) {
        this.authError.set('Táto doména ešte nie je pridaná v zozname povolených domén (Authorized domains) vo Firebase Console.');
      } else {
        this.authError.set('Prihlásenie cez Google sa nepodarilo. Skúste to prosím znova.');
      }
      return null;
    } finally {
      this.authLoading.set(false);
    }
  }

  async signOutUser(): Promise<void> {
    if (!this.auth) {
      return;
    }
    this.authLoading.set(true);
    try {
      await this.sdk.signOut(this.auth);
      this.currentUser.set(null);
    } finally {
      this.authLoading.set(false);
    }
  }

  // -------------------------------------------------------------------------
  // User Case Sync (/users/{uid})
  // -------------------------------------------------------------------------
  async ensureAndSaveUserCase(user: User, state: DriverCaseState): Promise<void> {
    if (!this.db) {
      return;
    }
    const path = `users/${user.uid}`;
    const userRef = this.sdk.doc(this.db, 'users', user.uid);
    const sanitizedMutable = {
      email: (user.email ?? 'neznamy@zadrzanyvodicak.sk').slice(0, 200),
      displayName: (user.displayName ?? '').slice(0, 120),
      activeInput: state.activeInput,
      lastResult: state.lastResult,
      timeline: state.timeline.slice(0, 15),
      reminders: state.reminders.slice(0, 50),
      secondStartChecklistDoneIds: state.secondStartChecklistDoneIds.slice(0, 10),
      updatedAt: this.sdk.serverTimestamp(),
    };

    try {
      const existingSnap = await this.sdk.getDoc(userRef);
      if (existingSnap.exists()) {
        await this.sdk.updateDoc(userRef, sanitizedMutable);
      } else {
        await this.sdk.setDoc(userRef, {
          uid: user.uid,
          role: 'driver',
          ...sanitizedMutable,
          createdAt: this.sdk.serverTimestamp(),
        });
      }
      this.syncError.set(null);
    } catch (error) {
      this.handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  async getUserCaseOnce(uid: string): Promise<Partial<DriverCaseState> | null> {
    if (!this.db) {
      return null;
    }
    const path = `users/${uid}`;
    try {
      // Iba odpoveď servera smie povedať, že účet je prázdny.
      const snap = await this.sdk.getDocFromServer(this.sdk.doc(this.db, 'users', uid));
      this.syncError.set(null);
      if (!snap.exists()) {
        return null;
      }
      const data = snap.data();
      return {
        activeInput: data['activeInput'],
        lastResult: data['lastResult'],
        timeline: Array.isArray(data['timeline']) ? data['timeline'] : [],
        reminders: Array.isArray(data['reminders']) ? data['reminders'] : [],
        secondStartChecklistDoneIds: Array.isArray(data['secondStartChecklistDoneIds'])
          ? data['secondStartChecklistDoneIds']
          : [],
        updatedAt: this.timestampToIso(data['updatedAt']),
      };
    } catch (error) {
      this.handleFirestoreError(error, OperationType.GET, path);
    }
  }

  subscribeUserCase(
    uid: string,
    onData: (partial: Partial<DriverCaseState> | null) => void,
    onError?: (error: CloudError) => void
  ): Unsubscribe {
    if (!this.db) {
      return () => undefined;
    }
    const path = `users/${uid}`;
    return this.sdk.onSnapshot(
      this.sdk.doc(this.db, 'users', uid),
      (snap) => {
        if (!snap.exists()) {
          onData(null);
          return;
        }
        const data = snap.data();
        onData({
          activeInput: data['activeInput'],
          lastResult: data['lastResult'],
          timeline: Array.isArray(data['timeline']) ? data['timeline'] : [],
          reminders: Array.isArray(data['reminders']) ? data['reminders'] : [],
          secondStartChecklistDoneIds: Array.isArray(data['secondStartChecklistDoneIds'])
            ? data['secondStartChecklistDoneIds']
            : [],
          updatedAt: this.timestampToIso(data['updatedAt']),
        });
      },
      (error) => {
        onError?.(this.reportError(error, OperationType.GET, path));
      }
    );
  }

  // -------------------------------------------------------------------------
  // Private Saved Legal Documents (/users/{uid}/documents/{docId})
  // -------------------------------------------------------------------------
  async saveUserDocument(user: User, docData: SavedDocument, currentState: DriverCaseState): Promise<void> {
    if (!this.db) {
      return;
    }
    // Ensure parent user document exists first (Master Gate)
    await this.ensureAndSaveUserCase(user, currentState);

    const safeId = this.sanitizeId(docData.id);
    const path = `users/${user.uid}/documents/${safeId}`;
    const docRef = this.sdk.doc(this.db, 'users', user.uid, 'documents', safeId);

    try {
      const existingSnap = await this.sdk.getDoc(docRef);
      const mutablePayload = {
        templateId: docData.templateId,
        title: docData.title.slice(0, 200),
        priceEur: Math.min(500, Math.max(0, Number(docData.priceEur) || 0)),
        requiresLawyerReview: Boolean(docData.requiresLawyerReview),
        lawyerReviewRequested: Boolean(docData.lawyerReviewRequested),
        formValues: docData.formValues,
        renderedText: docData.renderedText.slice(0, 15000),
        updatedAt: this.sdk.serverTimestamp(),
      };

      if (existingSnap.exists()) {
        await this.sdk.updateDoc(docRef, mutablePayload);
      } else {
        await this.sdk.setDoc(docRef, {
          id: safeId,
          uid: user.uid,
          ...mutablePayload,
          createdAt: this.sdk.serverTimestamp(),
        });
      }
      this.syncError.set(null);
    } catch (error) {
      this.handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  async deleteUserDocument(uid: string, docId: string): Promise<void> {
    if (!this.db) {
      return;
    }
    const safeId = this.sanitizeId(docId);
    const path = `users/${uid}/documents/${safeId}`;
    try {
      await this.sdk.deleteDoc(this.sdk.doc(this.db, 'users', uid, 'documents', safeId));
      this.syncError.set(null);
    } catch (error) {
      this.handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  subscribeUserDocuments(
    uid: string,
    onData: (docs: SavedDocument[]) => void,
    onError?: (error: CloudError) => void
  ): Unsubscribe {
    if (!this.db) {
      return () => undefined;
    }
    const path = `users/${uid}/documents`;
    const q = this.sdk.query(this.sdk.collection(this.db, 'users', uid, 'documents'), this.sdk.where('uid', '==', uid));
    return this.sdk.onSnapshot(
      q,
      (snapshot) => {
        const docs: SavedDocument[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data['id'] ?? d.id),
              templateId: data['templateId'],
              title: String(data['title'] ?? ''),
              priceEur: Number(data['priceEur'] ?? 0),
              requiresLawyerReview: Boolean(data['requiresLawyerReview']),
              lawyerReviewRequested: Boolean(data['lawyerReviewRequested']),
              createdAt: this.timestampToIso(data['createdAt']),
              formValues: data['formValues'],
              renderedText: String(data['renderedText'] ?? ''),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(docs);
      },
      (error) => {
        onError?.(this.reportError(error, OperationType.LIST, path));
      }
    );
  }

  // -------------------------------------------------------------------------
  // Partner Inquiries (/inquiries/{inquiryId})
  // -------------------------------------------------------------------------
  async createPartnerInquiry(user: User, inquiry: PartnerInquiry): Promise<void> {
    if (!this.db) {
      return;
    }
    const safeId = this.sanitizeId(inquiry.id);
    const path = `inquiries/${safeId}`;
    try {
      await this.sdk.setDoc(this.sdk.doc(this.db, 'inquiries', safeId), {
        id: safeId,
        uid: user.uid,
        specialistId: (inquiry.specialistId ?? '').slice(0, 64),
        specialistName: inquiry.specialistName.slice(0, 160),
        category: inquiry.category,
        region: inquiry.region.slice(0, 64),
        caseClassification: inquiry.caseClassification.slice(0, 240),
        urgency: inquiry.urgency,
        clientName: inquiry.clientName.slice(0, 120),
        clientPhone: inquiry.clientPhone.slice(0, 40),
        clientEmail: inquiry.clientEmail.slice(0, 160),
        message: inquiry.message.slice(0, 2000),
        status: 'Odoslaný kvalifikovaný dopyt',
        createdAt: this.sdk.serverTimestamp(),
        updatedAt: this.sdk.serverTimestamp(),
      });
      this.syncError.set(null);
    } catch (error) {
      if (await this.alreadyStored(error, this.sdk.doc(this.db, 'inquiries', safeId))) {
        this.syncError.set(null);
        return;
      }
      this.handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  subscribeUserInquiries(
    uid: string,
    onData: (items: PartnerInquiry[]) => void,
    onError?: (error: CloudError) => void
  ): Unsubscribe {
    if (!this.db) {
      return () => undefined;
    }
    const path = 'inquiries';
    const q = this.sdk.query(this.sdk.collection(this.db, 'inquiries'), this.sdk.where('uid', '==', uid));
    return this.sdk.onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => this.mapInquiryDoc(d.id, d.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(items);
      },
      (error) => {
        onError?.(this.reportError(error, OperationType.LIST, path));
      }
    );
  }

  subscribeAllInquiriesAdmin(onData: (items: PartnerInquiry[]) => void): Unsubscribe {
    if (!this.db) {
      return () => undefined;
    }
    const path = 'inquiries';
    return this.sdk.onSnapshot(
      this.sdk.collection(this.db, 'inquiries'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => this.mapInquiryDoc(d.id, d.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(items);
      },
      (error) => {
        this.reportError(error, OperationType.LIST, path);
        this.syncError.set(ADMIN_MESSAGE);
      }
    );
  }

  async updateInquiryStatusAdmin(inquiryId: string, status: InquiryStatus): Promise<void> {
    if (!this.db) {
      return;
    }
    const safeId = this.sanitizeId(inquiryId);
    const path = `inquiries/${safeId}`;
    try {
      await this.sdk.updateDoc(this.sdk.doc(this.db, 'inquiries', safeId), {
        status,
        updatedAt: this.sdk.serverTimestamp(),
      });
      this.syncError.set(null);
    } catch (error) {
      const failure = this.reportError(error, OperationType.UPDATE, path);
      this.syncError.set(ADMIN_MESSAGE);
      throw failure;
    }
  }

  // -------------------------------------------------------------------------
  // Service Package Orders (/serviceOrders/{orderId})
  // -------------------------------------------------------------------------
  async createServiceOrder(user: User, order: ServicePackageOrder): Promise<void> {
    if (!this.db) {
      return;
    }
    const safeId = this.sanitizeId(order.id);
    const path = `serviceOrders/${safeId}`;
    try {
      await this.sdk.setDoc(this.sdk.doc(this.db, 'serviceOrders', safeId), {
        id: safeId,
        uid: user.uid,
        packageId: order.packageId,
        packageName: order.packageName.slice(0, 120),
        basePriceEur: order.basePriceEur,
        addLawyerAppealReview: Boolean(order.addLawyerAppealReview),
        totalPriceEur: Math.min(250, Math.max(49, Number(order.totalPriceEur) || 49)),
        clientName: order.clientName.slice(0, 120),
        clientPhone: order.clientPhone.slice(0, 40),
        clientEmail: order.clientEmail.slice(0, 160),
        region: order.region.slice(0, 64),
        caseSummary: order.caseSummary.slice(0, 2000),
        status: 'Evidovaná objednávka',
        createdAt: this.sdk.serverTimestamp(),
        updatedAt: this.sdk.serverTimestamp(),
      });
      this.syncError.set(null);
    } catch (error) {
      if (await this.alreadyStored(error, this.sdk.doc(this.db, 'serviceOrders', safeId))) {
        this.syncError.set(null);
        return;
      }
      this.handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  subscribeUserServiceOrders(
    uid: string,
    onData: (items: ServicePackageOrder[]) => void,
    onError?: (error: CloudError) => void
  ): Unsubscribe {
    if (!this.db) {
      return () => undefined;
    }
    const path = 'serviceOrders';
    const q = this.sdk.query(this.sdk.collection(this.db, 'serviceOrders'), this.sdk.where('uid', '==', uid));
    return this.sdk.onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => this.mapOrderDoc(d.id, d.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(items);
      },
      (error) => {
        onError?.(this.reportError(error, OperationType.LIST, path));
      }
    );
  }

  subscribeAllServiceOrdersAdmin(onData: (items: ServicePackageOrder[]) => void): Unsubscribe {
    if (!this.db) {
      return () => undefined;
    }
    const path = 'serviceOrders';
    return this.sdk.onSnapshot(
      this.sdk.collection(this.db, 'serviceOrders'),
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => this.mapOrderDoc(d.id, d.data()))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(items);
      },
      (error) => {
        this.reportError(error, OperationType.LIST, path);
        this.syncError.set(ADMIN_MESSAGE);
      }
    );
  }

  async updateServiceOrderStatusAdmin(
    orderId: string,
    status: ServiceOrderStatus
  ): Promise<void> {
    if (!this.db) {
      return;
    }
    const safeId = this.sanitizeId(orderId);
    const path = `serviceOrders/${safeId}`;
    try {
      await this.sdk.updateDoc(this.sdk.doc(this.db, 'serviceOrders', safeId), {
        status,
        updatedAt: this.sdk.serverTimestamp(),
      });
      this.syncError.set(null);
    } catch (error) {
      const failure = this.reportError(error, OperationType.UPDATE, path);
      this.syncError.set(ADMIN_MESSAGE);
      throw failure;
    }
  }

  private mapInquiryDoc(id: string, data: Record<string, unknown>): PartnerInquiry {
    return {
      id: String(data['id'] ?? id),
      uid: String(data['uid'] ?? ''),
      specialistId: String(data['specialistId'] ?? ''),
      specialistName: String(data['specialistName'] ?? ''),
      category: data['category'] as PartnerInquiry['category'],
      region: data['region'] as PartnerInquiry['region'],
      caseClassification: String(data['caseClassification'] ?? ''),
      urgency: data['urgency'] as PartnerInquiry['urgency'],
      clientName: String(data['clientName'] ?? ''),
      clientPhone: String(data['clientPhone'] ?? ''),
      clientEmail: String(data['clientEmail'] ?? ''),
      message: String(data['message'] ?? ''),
      status: data['status'] as InquiryStatus,
      createdAt: this.timestampToIso(data['createdAt']),
    };
  }

  private mapOrderDoc(id: string, data: Record<string, unknown>): ServicePackageOrder {
    return {
      id: String(data['id'] ?? id),
      uid: String(data['uid'] ?? ''),
      packageId: data['packageId'] as ServicePackageOrder['packageId'],
      packageName: String(data['packageName'] ?? ''),
      basePriceEur: Number(data['basePriceEur'] ?? 49),
      addLawyerAppealReview: Boolean(data['addLawyerAppealReview']),
      totalPriceEur: Number(data['totalPriceEur'] ?? 49),
      clientName: String(data['clientName'] ?? ''),
      clientPhone: String(data['clientPhone'] ?? ''),
      clientEmail: String(data['clientEmail'] ?? ''),
      region: data['region'] as ServicePackageOrder['region'],
      caseSummary: String(data['caseSummary'] ?? ''),
      status: data['status'] as ServiceOrderStatus,
      createdAt: this.timestampToIso(data['createdAt']),
    };
  }

  /** Pravidlá nedovolia zapísať ten istý záznam druhýkrát. Odmietnutie preto môže znamenať, že už v účte je. */
  private async alreadyStored(error: unknown, ref: DocumentReference): Promise<boolean> {
    if ((error as { code?: unknown } | null)?.code !== 'permission-denied') {
      return false;
    }
    try {
      return (await this.sdk.getDocFromServer(ref)).exists();
    } catch {
      return false;
    }
  }

  private sanitizeId(raw: string): string {
    const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
  }

  private timestampToIso(value: unknown): string {
    if (value instanceof this.sdk.Timestamp) {
      return value.toDate().toISOString();
    }
    if (typeof value === 'string') {
      return value;
    }
    return new Date().toISOString();
  }
}
