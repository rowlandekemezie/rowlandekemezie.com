// Gateway inputs that work before, without and alongside the engine (DESIGN.md 4.5): Enter,
// Esc and the Still image button. It ships in the page-level portal chunk next to boot.ts, so
// it stays small and consumes only the PortalBoot contract.
import type { PortalBoot } from '../../scripts/portal/boot';

export function bindGatewayControls(world: HTMLElement, boot: PortalBoot): void {
  const realms = world.querySelector<HTMLElement>('#realms');
  const still = world.querySelector<HTMLButtonElement>('[data-portal-still]');
  // Document offset of #realms while a smooth scroll from Enter is in flight, else -1.
  let target = -1;
  const settle = (): void => {
    target = -1;
  };

  world.querySelector('[data-portal-enter]')?.addEventListener('click', (event) => {
    const e = event as MouseEvent;
    // Modified clicks (new tab, new window) and non-primary buttons stay native.
    if (!realms || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    target = smooth ? realms.getBoundingClientRect().top + scrollY : -1;
    realms.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'start' });
    history.replaceState(null, '', '#realms');
    world.querySelector<HTMLElement>('#realms-heading')?.focus({ preventScroll: true });
    setTimeout(settle, 2000);
  });

  addEventListener('scrollend', settle);
  // Esc finishes the jump at once instead of riding out the smooth scroll. Chromium carries a
  // running smooth scroll on past an instant one rather than cancelling it, so the jump is
  // repeated on the next frame.
  addEventListener('keydown', (e) => {
    if (e.key == 'Escape' && target >= 0) {
      const top = target;
      const jump = (): void => scrollTo({ top, behavior: 'instant' });
      settle();
      jump();
      requestAnimationFrame(jump);
    }
  });

  if (still) {
    // A stored preference comes back pressed; boot has already applied it. The attribute, not the
    // ariaPressed property, which older browsers (Firefox before 119) do not reflect.
    const press = (on: boolean): void => still.setAttribute('aria-pressed', String(on));
    // Pressed means no motion: a stored still, or reduced motion without the opt-in (still frames).
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let pref: string | undefined;
    try {
      pref = localStorage['rowland.motion'];
    } catch {}
    press(world.dataset.portalReason == 'still' || (reduce.matches && pref != 'motion'));
    still.addEventListener('click', () => {
      const on = still.getAttribute('aria-pressed') != 'true';
      press(on);
      if (on && !reduce.matches) {
        try {
          localStorage['rowland.motion'] = 'still';
        } catch {}
        boot.still();
        // Reduced motion: play opts into the moving scene, pause returns to still frames. Otherwise
        // play clears the stored still. resume() stores the choice and re-runs the gates.
      } else boot.resume(!on && reduce.matches);
    });
  }
}
