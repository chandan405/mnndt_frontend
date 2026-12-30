import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

interface AnimatedWord {
  key: string;
  isAccent: boolean;
  chars: Array<{ key: string; char: string; delayMs: number }>;
}

@Component({
  selector: 'malla-hero',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './hero.component.html',
})
export class HeroComponent {
  readonly eyebrow = input<string>('');
  readonly title = input.required<string>();
  readonly tagline = input<string>('');
  readonly subtitle = input<string>('');
  readonly primaryCtaLabel = input<string>('');
  readonly primaryCtaLink = input<string>('');
  readonly secondaryCtaLabel = input<string>('');
  readonly secondaryCtaLink = input<string>('');
  readonly backgroundImageUrl = input<string>('');
  readonly backgroundVideoUrl = input<string>('');
  readonly fullScreen = input<boolean>(false);

  protected readonly animatedTitleWords = computed((): AnimatedWord[] => {
    const raw = this.title().trim();
    if (!raw) return [];

    const firstPeriodIdx = raw.indexOf('. ');
    const splitPos = firstPeriodIdx >= 0 ? firstPeriodIdx + 2 : raw.length;
    const words = raw.split(/\s+/);

    let charOffset = 0;
    let runningLen = 0;
    return words.map((word, wIdx) => {
      const isAccent = firstPeriodIdx >= 0 && runningLen >= splitPos;
      runningLen += word.length + 1;
      const chars = Array.from(word).map((char, cIdx) => {
        const delayMs = charOffset * 22;
        charOffset += 1;
        return { key: `${wIdx}-${cIdx}`, char, delayMs };
      });
      return { key: `w-${wIdx}`, isAccent, chars };
    });
  });
}
