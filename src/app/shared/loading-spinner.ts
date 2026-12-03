import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (variant() === 'overlay') {
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        class="no-print fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FBF9F5]/88 backdrop-blur-xs px-6"
      >
        <div class="flex flex-col items-center rounded-2xl border border-[#E5E0D5] bg-white px-8 py-7 shadow-lg">
          <div class="relative flex h-16 w-16 items-center justify-center">
            <svg
              viewBox="0 0 64 64"
              class="zv-spinner-orbit h-16 w-16"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r="29"
                fill="none"
                stroke="#E5E0D5"
                stroke-width="2.5"
              />
              <path
                d="M 32 3 A 29 29 0 0 1 61 32"
                fill="none"
                stroke="#B45309"
                stroke-width="3"
                stroke-linecap="round"
              />
            </svg>
            <img
              src="/brand/logo-mark.svg"
              alt=""
              width="44"
              height="44"
              class="absolute h-11 w-11 rounded-full"
            />
          </div>
          <div class="mt-4 font-serif-editorial text-sm font-semibold text-[#0F1D36]">
            zadrzanyvodicak.sk
          </div>
          <p class="mt-1 text-xs text-slate-600">
            {{ label() }}
          </p>
        </div>
      </div>
    } @else if (variant() === 'card') {
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        class="flex flex-col items-center justify-center rounded-xl border border-[#E5E0D5] bg-white px-6 py-10 text-center shadow-xs"
      >
        <div class="relative flex h-14 w-14 items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            class="zv-spinner-orbit h-14 w-14"
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="29" fill="none" stroke="#E5E0D5" stroke-width="2.5" />
            <path
              d="M 32 3 A 29 29 0 0 1 61 32"
              fill="none"
              stroke="#B45309"
              stroke-width="3"
              stroke-linecap="round"
            />
          </svg>
          <img
            src="/brand/logo-mark.svg"
            alt=""
            width="38"
            height="38"
            class="absolute h-9.5 w-9.5 rounded-full"
          />
        </div>
        <p class="mt-3 text-sm font-medium text-[#0F1D36]">{{ label() }}</p>
        @if (sublabel()) {
          <p class="mt-1 text-xs text-slate-500">{{ sublabel() }}</p>
        }
      </div>
    } @else {
      <span
        role="status"
        aria-live="polite"
        aria-busy="true"
        class="inline-flex items-center gap-2"
      >
        <span
          class="relative inline-flex shrink-0 items-center justify-center"
          [class]="size() === 'sm' ? 'h-4.5 w-4.5' : size() === 'lg' ? 'h-10 w-10' : 'h-6 w-6'"
        >
          <svg
            viewBox="0 0 36 36"
            class="zv-spinner-orbit h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              [attr.stroke]="tone() === 'light' ? 'rgba(255,255,255,0.28)' : '#E5E0D5'"
              stroke-width="3"
            />
            <path
              d="M 18 3 A 15 15 0 0 1 33 18"
              fill="none"
              [attr.stroke]="tone() === 'light' ? '#F59E0B' : '#B45309'"
              stroke-width="3.2"
              stroke-linecap="round"
            />
          </svg>
          @if (size() !== 'sm') {
            <img
              [src]="tone() === 'light' ? '/brand/logo-mark-light.svg' : '/brand/logo-mark.svg'"
              alt=""
              class="absolute rounded-full"
              [class]="size() === 'lg' ? 'h-6.5 w-6.5' : 'h-3.5 w-3.5'"
            />
          }
        </span>
        @if (label()) {
          <span class="text-xs font-medium">{{ label() }}</span>
        } @else {
          <span class="sr-only">Načítavam...</span>
        }
      </span>
    }
  `,
})
export class LoadingSpinner {
  readonly variant = input<'inline' | 'card' | 'overlay'>('inline');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly tone = input<'dark' | 'light'>('dark');
  readonly label = input<string>('Načítavam...');
  readonly sublabel = input<string>('');
}
