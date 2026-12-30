import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-terms',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[900px] px-4 py-8 sm:px-6 sm:py-12">
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Právne informácie</span>
          <span aria-hidden="true">·</span>
          <span>Všeobecné podmienky používania</span>
          <span aria-hidden="true">·</span>
          <span>Aktualizované december 2026</span>
        </div>
        <h1 class="mt-2 text-2xl sm:text-3xl font-bold text-[#0F1D36] lg:text-4xl">
          Podmienky používania (Terms of Service)
        </h1>
        <p class="mt-2 text-sm text-slate-600">
          Pravidlá používania digitálnej platformy na adrese <strong>zadrzanyvodicak.vorkei.com</strong>, prevádzkovanej spoločnosťou EB-EU s. r. o.
        </p>
      </div>

      <div class="mt-6 rounded-xl border border-amber-300/60 bg-amber-50/70 p-4 text-xs leading-relaxed text-[#92400E]">
        <strong>Poznámka k verzii dokumentu:</strong> Toto znenie predstavuje základnú predprodukčnú verziu pre potreby spustenia platformy a overenia prihlásenia cez Google. Finálne VOP, reklamačný poriadok a poučenie o odstúpení od zmluvy doplníme po záverečnej revízii advokátskej kancelárie.
      </div>

      <div class="mt-8 space-y-8 text-sm leading-relaxed text-slate-700">
        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6">
          <h2 class="text-lg font-semibold text-[#0F1D36]">1. Prevádzkovateľ a charakter služby</h2>
          <p class="mt-2">
            Platformu na adrese <strong>zadrzanyvodicak.vorkei.com</strong> prevádzkuje <strong>EB-EU s. r. o.</strong>, Kukučínova 22, 974 01 Banská Bystrica, IČO: 51226511, DIČ: 2120638003 (nie je platiteľom DPH), zapísaná v ORSR Okresného súdu Banská Bystrica, Oddiel: Sro, Vložka č.: 49430/S, kontakt: <a href="mailto:support@vorkei.com" class="font-semibold text-[#B45309] hover:underline">support@vorkei.com</a>, +421 907 309 130.
          </p>
          <p class="mt-2">
            Portál je <strong>nezávislá informačná a technologická platforma</strong>. Nie je prepojený s Policajným zborom SR ani Ministerstvom vnútra SR. <strong>EB-EU s. r. o. nie je advokátska kancelária</strong> a neposkytuje individuálne právne služby ani obhajobu v zmysle zákona č. 586/2003 Z. z. o advokácii.
          </p>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">2. Informačný charakter nástrojov a výpočtov</h2>
          <ul class="list-disc pl-5 space-y-1.5">
            <li>Kalkulačka vrátenia vodičského preukazu, články v poradni a projekt <em>Druhý štart</em> majú výlučne orientačný a informačný charakter.</li>
            <li>Kalkulačka zostatkového alkoholu používa teoretický model a <strong>nezaručuje nulovú hladinu alkoholu ani bezpečnú jazdu</strong>. Pri akýchkoľvek pochybnostiach vozidlo neveďte.</li>
            <li>Všeobecné vzory žiadostí v generátore dokumentov nenahrádzajú individuálnu právnu radu. Používateľ zodpovedá za pravdivosť údajov, ktoré do dokumentu zadáva.</li>
            <li>Žiadna časť platformy negarantuje vrátenie vodičského preukazu ani konkrétny výsledok konania pred správnym orgánom či súdom.</li>
          </ul>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">3. Používateľský účet a synchronizácia</h2>
          <p>
            Modul <em>Môj prípad</em> je možné používať lokálne bez registrácie. Prihlásením cez Google účet používateľ dobrovoľne aktivuje cloudovú synchronizáciu svojho prípadu a súhlasí so spracúvaním údajov podľa <a routerLink="/ochrana-udajov" class="font-semibold text-[#B45309] hover:underline">Zásad ochrany osobných údajov</a>.
          </p>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">4. Platené služby a odborní partneri</h2>
          <p>
            EB-EU s. r. o. poskytuje a účtuje iba všeobecné vzory podaní a organizačno-technickú asistenciu za zobrazenú konečnú cenu. Nie je platiteľom DPH.
          </p>
          <p>
            Objednávka asistencie cez formulár je nezáväzná. Zmluva ani povinnosť platiť ňou nevzniká; o ďalšom postupe a platbe sa dohodneme až po našom potvrdení.
          </p>
          <p>
            Právne, psychologické, lekárske a výcvikové služby poskytujú a účtujú priamo nezávislí odborníci na základe vlastnej dohody s klientom. Kontrola podania advokátom ani zastupovanie nie sú súčasťou žiadneho balíka portálu.
          </p>
          <p>
            Vyhľadávanie odborníkov a odoslanie dopytu je pre vodičov bezplatné. Odborníci môžu platiť pevné predplatné za prezentáciu profilu, ktoré nezávisí od počtu klientov ani od ich odmeny. Platené umiestnenie označujeme ako „Sponzorovaný profil“.
          </p>
        </section>

        <section class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 space-y-3">
          <h2 class="text-lg font-semibold text-[#0F1D36]">5. Zodpovednosť a záverečné ustanovenia</h2>
          <p>
            Prevádzkovateľ nenesie zodpovednosť za škody vzniknuté nesprávnym vyplnením vzorov, nedodržaním zákonných lehôt používateľom alebo spoliehaním sa na orientačné výpočty. Tieto podmienky sa riadia právnym poriadkom Slovenskej republiky.
          </p>
          <p>
            V prípade otázok nás kontaktujte na <a href="mailto:support@vorkei.com" class="font-semibold text-[#B45309] hover:underline">support@vorkei.com</a>.
          </p>
        </section>
      </div>

      <div class="mt-8 flex flex-wrap items-center gap-4 border-t border-[#E5E0D5] pt-6 text-xs">
        <a routerLink="/ochrana-udajov" class="inline-flex items-center gap-1.5 font-semibold text-[#0F1D36] hover:text-[#B45309]">
          <mat-icon class="text-[16px]">privacy_tip</mat-icon>
          <span>Ochrana osobných údajov (GDPR) →</span>
        </a>
        <a routerLink="/" class="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0F1D36]">
          <mat-icon class="text-[16px]">arrow_back</mat-icon>
          <span>Späť na úvodnú stránku</span>
        </a>
      </div>
    </div>
  `,
})
export class TermsPage {}
