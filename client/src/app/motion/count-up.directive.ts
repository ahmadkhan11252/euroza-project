import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from "@angular/core";
import { RevealService } from "./reveal.service";

@Directive({
  selector: "[appCountUp]",
  standalone: true
})
export class CountUpDirective implements OnInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly reveal = inject(RevealService);

  @Input() target = 0;
  @Input() suffix = "";
  @Input() duration = 1600;

  ngOnInit(): void {
    this.reveal.count(this.host.nativeElement, Number(this.target), this.suffix || "", Number(this.duration) || 1600);
  }

  ngOnDestroy(): void {
    this.reveal.forget(this.host.nativeElement);
  }
}
