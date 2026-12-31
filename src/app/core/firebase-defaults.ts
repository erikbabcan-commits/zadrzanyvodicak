/**
 * Firebase už pri načítaní hľadá predvolené nastavenia v `document.cookie`.
 * Nastavenia mu odovzdávame priamo, preto tu hľadanie vypneme.
 * Tento súbor sa musí importovať skôr ako čokoľvek z `firebase/*`.
 */
(globalThis as { __FIREBASE_DEFAULTS__?: object }).__FIREBASE_DEFAULTS__ ??= {};

export {};
