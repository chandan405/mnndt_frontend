import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
} from '@angular/core';

@Directive({
  selector: '[mallaReveal]',
  standalone: true,
})
export class RevealOnScrollDirective implements AfterViewInit {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly revealDelay = input<number>(0);
  readonly revealDirection = input<
    'up' | 'left' | 'right' | 'scale' | 'bounce' | 'zoom-bounce'
  >('up');

  ngAfterViewInit(): void {
    const node = this.el.nativeElement;
    if (!isPlatformBrowser(this.platformId) || typeof IntersectionObserver === 'undefined') {
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    node.classList.add('malla-reveal');
    node.setAttribute('data-reveal', this.revealDirection());
    const delay = this.revealDelay();
    if (delay > 0) {
      node.style.transitionDelay = `${delay}ms`;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.94) {
      node.classList.add('malla-reveal-hidden');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          node.classList.remove('malla-reveal-hidden');
          node.classList.add('malla-reveal-visible');
        });
      });
      return;
    }

    node.classList.add('malla-reveal-hidden');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.remove('malla-reveal-hidden');
            node.classList.add('malla-reveal-visible');
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(node);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }
}
