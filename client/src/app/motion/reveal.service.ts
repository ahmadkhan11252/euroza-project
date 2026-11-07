import { isPlatformBrowser } from "@angular/common";
import { Injectable, PLATFORM_ID, inject } from "@angular/core";

export type RevealVariant = "up" | "left" | "right" | "zoom" | "fade";

type RevealOptions = {
  variant: RevealVariant;
  delay: number;
  stagger: boolean;
  onLoad: boolean;
};

@Injectable({ providedIn: "root" })
export class RevealService {
  private readonly platformId = inject(PLATFORM_ID);
  private observer: IntersectionObserver | null = null;
  private readonly callbacks = new Map<HTMLElement, () => void>();
  private readonly revealedGroups = new WeakSet<HTMLElement>();

  canAnimate(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    if (!("IntersectionObserver" in window)) return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  arm(host: HTMLElement, options: RevealOptions): () => void {
    if (!this.canAnimate()) return () => undefined;
    if (options.stagger) return this.armGroup(host, options);
    this.prepare(host, options.variant, options.delay, 0);
    if (options.onLoad) this.showSoon([host]);
    else this.observe(host, () => this.show(host));
    return () => this.forget(host);
  }

  observe(element: HTMLElement, callback: () => void): void {
    const observer = this.shared();
    if (!observer) {
      callback();
      return;
    }
    this.callbacks.set(element, callback);
    observer.observe(element);
  }

  forget(element: HTMLElement): void {
    this.callbacks.delete(element);
    this.observer?.unobserve(element);
  }

  count(element: HTMLElement, target: number, suffix: string, duration: number): void {
    const finalText = String(target) + suffix;
    if (!isPlatformBrowser(this.platformId)) {
      element.textContent = finalText;
      return;
    }
    if (!this.canAnimate() || !Number.isFinite(target)) {
      element.textContent = finalText;
      return;
    }
    this.observe(element, () => this.runCount(element, target, suffix, duration));
  }

  private shared(): IntersectionObserver | null {
    if (!this.canAnimate()) return null;
    if (!this.observer) {
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const element = entry.target as HTMLElement;
          const callback = this.callbacks.get(element);
          this.observer?.unobserve(element);
          this.callbacks.delete(element);
          callback?.();
        });
      }, { threshold: 0.15, rootMargin: "0px 0px -10% 0px" });
    }
    return this.observer;
  }

  private armGroup(host: HTMLElement, options: RevealOptions): () => void {
    const watch = new MutationObserver(() => this.prepareGroup(host, options));
    watch.observe(host, { childList: true });
    this.prepareGroup(host, options);
    if (!options.onLoad) {
      this.observe(host, () => {
        this.revealedGroups.add(host);
        this.children(host).forEach((child) => this.show(child));
      });
    }
    return () => {
      watch.disconnect();
      this.forget(host);
    };
  }

  private prepareGroup(host: HTMLElement, options: RevealOptions): void {
    const fresh: HTMLElement[] = [];
    this.children(host).forEach((child, index) => {
      if (child.dataset["revealBound"]) return;
      const slot = this.slot(index);
      this.prepare(child, options.variant, options.delay, slot);
      fresh.push(child);
    });
    if (fresh.length && (options.onLoad || this.revealedGroups.has(host))) this.showSoon(fresh);
  }

  private prepare(element: HTMLElement, variant: RevealVariant, delay: number, index: number): void {
    element.dataset["revealBound"] = "1";
    element.dataset["reveal"] = variant;
    element.style.setProperty("--i", String(index));
    element.style.setProperty("--reveal-delay", delay + "ms");
    element.classList.add("reveal-hide");
  }

  private showSoon(elements: HTMLElement[]): void {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => elements.forEach((element) => this.show(element)));
    });
  }

  private show(element: HTMLElement): void {
    element.classList.add("reveal-show");
    const settle = (event: TransitionEvent) => {
      if (event.target !== element) return;
      if (event.propertyName !== "opacity" && event.propertyName !== "transform") return;
      element.classList.add("reveal-settled");
      element.removeEventListener("transitionend", settle);
    };
    element.addEventListener("transitionend", settle);
  }

  private children(host: HTMLElement): HTMLElement[] {
    return Array.from(host.children).filter((node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== "ROUTER-OUTLET");
  }

  private slot(index: number): number {
    const mobile = window.matchMedia("(max-width: 900px)").matches;
    return mobile ? Math.min(index, 5) : index;
  }

  private runCount(element: HTMLElement, target: number, suffix: string, duration: number): void {
    if (element.dataset["counted"]) return;
    element.dataset["counted"] = "1";
    const started = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / Math.max(duration, 1));
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased)) + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else element.textContent = String(target) + suffix;
    };
    requestAnimationFrame(step);
  }
}
