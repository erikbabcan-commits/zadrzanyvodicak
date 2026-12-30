import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[900px] px-4 py-8 sm:px-6 sm:py-12">
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Právne informácie</span>
          <span aria-hidden="true">·</span>
          <span>GDPR a zákon č. 18/2018 Z. z.</span>
          <span aria-hidden="true">·</span>
          <span>Aktualizované december 2026</span>
        </div>
        <h1 class="mt-2 text-2xl sm:text-3xl font-bold text-[#0F1D36] lg:text-4xl">
          Zásady ochrany osobných údajov (Privacy Policy)
        </h1>
        <p class="mt-2 text-sm text-slate-600">
          Informácie o tom, aké údaje spracúva portál na adrese <strong>zadrzanyvodicak.vorkei.com</strong>, na aký účel, ako ich chránime a aké máte práva.
        </p>
      </div>

      <div class="mt-6 rounded-xl border border-amber-300/60 bg-amber-50/70 p-4 text-xs leading-relaxed text-[#92400E]">
        <strong>Poznámka k verzii dokumentu:</strong> Toto znenie predstavuje základnú predprodukčnú verziu pre potreby spustenia platformy a overenia prihlásenia cez Google. Finálne znenie vrátane posúdenia osobitných kategórií údajov podlieha záverečnej revízii advokátskej kancelárie.
      </div>

      <div class="mt-8 space-y-8 text-sm leading-relaxed text-slate-700">
        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6">
          <h2 class="text-lg font-semibold text-[#0F1D36]">1. Prevádzkovateľ osobných údajov</h2>
          <p class="mt-2">
            Prevádzkovateľom portálu na adrese <strong>zadrzanyvodicak.vorkei.com</strong> je:
          </p>
          <ul class="mt-3 space-y-1 text-xs sm:text-sm text-slate-700">
            <li><strong>Obchodné meno:</strong> EB-EU s. r. o.</li>
            <li><strong>Sídlo:</strong> Kukučínova 22, 974 01 Banská Bystrica</li>
            <li><strong>Zápis:</strong> Okresný súd Banská Bystrica, Oddiel: Sro, Vložka číslo: 49430/S</li>
            <li><strong>IČO:</strong> 51226511 · <strong>DIČ:</strong> 2120638003 (nie je platiteľom DPH)</li>
            <li><strong>Konateľ:</strong> Erik Babčan</li>
            <li><strong>Kontakt:</strong> <a href="mailto:support@vorkei.com" class="font-semibold text-[#B45309] hover:underline">support@vorkei.com</a> · +421 907 309 130</li>
          </ul>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">2. Aké údaje spracúvame</h2>
          <p>
            Rozsah údajov závisí od toho, ktoré nástroje portálu využívate:
          </p>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>Lokálne používanie bez prihlásenia:</strong> vstupy z kalkulačiek, časová os a pripomienky v module <em>Môj prípad</em> sa ukladajú výlučne vo vašom prehliadači (<code>localStorage</code>). Výnimkou sú dopyty a objednávky, ktoré sami odošlete.</li>
            <li><strong>Prihlásenie cez Google (Firebase Authentication):</strong> meno, e-mailová adresa, stav overenia e-mailu, identifikátor používateľa (UID) a voliteľne profilová fotografia na synchronizáciu vášho prípadu.</li>
            <li><strong>Synchronizácia prípadu (Cloud Firestore):</strong> uložené výsledky kalkulačky, časová os, vlastné pripomienky a vygenerované dokumenty (ktoré si sami vyplníte, napr. meno, adresa, dátum narodenia, číslo vodičského preukazu alebo spisová značka).</li>
            <li><strong>Dopyty a objednávky:</strong> kontaktné údaje a stručný popis prípadu, ktoré odošlete prostredníctvom dopytu na odborníka alebo nezáväznej objednávky balíka asistencie. Odosielajú sa e-mailom do schránky prevádzkovateľa portálu, a to aj bez prihlásenia. Kópia ostáva vo vašom prehliadači a po prihlásení aj vo vašom účte.</li>
          </ul>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">3. Účel a právny základ spracúvania</h2>
          <ul class="list-disc pl-5 space-y-1.5">
            <li>Poskytovanie funkcií portálu, uloženie a synchronizácia vášho prípadu (plnenie zmluvy / predzmluvné vzťahy podľa čl. 6 ods. 1 písm. b) GDPR).</li>
            <li>Prijatie dopytu a jeho odovzdanie odborníkovi alebo spracovanie objednávky (váš súhlas / plnenie zmluvy).</li>
            <li>Splnenie zákonných povinností prevádzkovateľa, najmä účtovných a daňových predpisov (čl. 6 ods. 1 písm. c) GDPR).</li>
            <li>Zabezpečenie a prevencia zneužitia portálu (oprávnený záujem podľa čl. 6 ods. 1 písm. f) GDPR).</li>
          </ul>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">4. Príjemcovia a spracovatelia</h2>
          <p>Údaje nepredávame tretím stranám. Spracúvajú sa len v nevyhnutnom rozsahu prostredníctvom:</p>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>Google LLC / Firebase</strong> (autentifikácia Google Sign-In a cloudová databáza Firestore).</li>
            <li><strong>Vercel Inc.</strong> (hosting a doručovanie webovej aplikácie).</li>
            <li><strong>Websupport</strong> (poskytovateľ e-mailovej schránky, do ktorej prichádzajú dopyty a objednávky).</li>
            <li><strong>Stripe Payments Europe</strong> (spracovanie online platieb po ich aktivácii).</li>
            <li><strong>Konkrétny odborník</strong> (advokát, dopravný psychológ, lekár alebo autoškola) — výlučne na základe súhlasu, ktorý zaškrtnete pri odoslaní dopytu. Súhlas môžete kedykoľvek odvolať na support@vorkei.com.</li>
          </ul>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">5. Bezpečnosť a uchovávanie údajov</h2>
          <p>
            Cloudové dáta v databáze Firestore sú chránené prísnymi bezpečnostnými pravidlami — každý používateľ má prístup výlučne k vlastnému profilu a vlastným dokumentom. Lokálne dáta v prehliadači môžete kedykoľvek vymazať jedným kliknutím v sekcii <em>Môj prípad</em>. Údaje uchovávame len po dobu potrebnú na poskytovanie služby alebo po dobu vyžadovanú zákonom.
          </p>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">6. Vaše práva</h2>
          <p>
            Podľa GDPR máte právo na prístup k údajom, ich opravu, vymazanie („právo na zabudnutie“), obmedzenie spracúvania, prenosnosť údajov (napr. cez export JSON v <em>Môj prípad</em>), právo namietať a právo podať sťažnosť na Úrad na ochranu osobných údajov SR (<code>dataprotection.gov.sk</code>).
          </p>
          <p>
            Pre uplatnenie svojich práv nás kontaktujte na <a href="mailto:support@vorkei.com" class="font-semibold text-[#B45309] hover:underline">support@vorkei.com</a>.
          </p>
        </section>
      </div>

      <div class="mt-8 flex flex-wrap items-center gap-4 border-t border-[#E5E0D5] pt-6 text-xs">
        <a routerLink="/podmienky-pouzivania" class="inline-flex items-center gap-1.5 font-semibold text-[#0F1D36] hover:text-[#B45309]">
          <mat-icon class="text-[16px]">description</mat-icon>
          <span>Podmienky používania →</span>
        </a>
        <a routerLink="/" class="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0F1D36]">
          <mat-icon class="text-[16px]">arrow_back</mat-icon>
          <span>Späť na úvodnú stránku</span>
        </a>
      </div>
    </div>
  `,
})
export class PrivacyPage {}
