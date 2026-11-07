import { AfterViewInit, Directive, ElementRef, Input, OnDestroy, inject } from "@angular/core";
import { RevealService, RevealVariant } from "./reveal.service";

@Directive({
  selector: "[appReveal]",
  standalone: true
})
export class RevealDirective implements AfterViewInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly reveal = inject(RevealService);
  private release: () => void = () => undefined;

  @Input() appReveal: RevealVariant | "" = "up";
  @Input() revealDelay = 0;
  @Input() revealStagger = false;
  @Input() revealOnLoad = false;

  ngAfterViewInit(): void {
    const element = this.host.nativeElement;
    const variant = this.appReveal || (element.getAttribute("appReveal") as RevealVariant | null) || "up";
    this.release = this.reveal.arm(element, {
      variant,
      delay: Number(this.revealDelay || element.getAttribute("revealDelay") || 0),
      stagger: this.revealStagger || element.hasAttribute("revealStagger"),
      onLoad: this.revealOnLoad || element.hasAttribute("revealOnLoad")
    });
  }

  ngOnDestroy(): void {
    this.release();
  }
}
