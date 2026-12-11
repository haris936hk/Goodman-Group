import { expect, test } from '@playwright/test';

async function measureGlowError(
  page: import('@playwright/test').Page,
  selector: string,
  xProp: string,
  yProp: string,
  pointerX: number,
  pointerY: number,
) {
  return page.locator(selector).first().evaluate(
    (card, { xPropName, yPropName, cx, cy }) => {
      const rect = card.getBoundingClientRect();
      const rawX = (card as HTMLElement).style.getPropertyValue(xPropName);
      const rawY = (card as HTMLElement).style.getPropertyValue(yPropName);
      const actualX = parseFloat(rawX);
      const actualY = parseFloat(rawY);
      const expectedX = cx - rect.left - card.clientLeft;
      const expectedY = cy - rect.top - card.clientTop;
      return {
        rawX,
        rawY,
        dx: Number.isFinite(actualX) ? Math.abs(actualX - expectedX) : Infinity,
        dy: Number.isFinite(actualY) ? Math.abs(actualY - expectedY) : Infinity,
        rectTop: rect.top,
      };
    },
    { xPropName: xProp, yPropName: yProp, cx: pointerX, cy: pointerY },
  );
}

test('keeps MouseGlowCard glow aligned with pointer across move, hover lift, and scroll on home', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');

  const card = page.locator('.company-card').first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  const initialBox = await card.boundingBox();
  expect(initialBox).not.toBeNull();

  // Move pointer directly onto the card and verify immediate alignment
  const p1x = Math.round(initialBox!.x + initialBox!.width * 0.35);
  const p1y = Math.round(initialBox!.y + initialBox!.height * 0.45);
  await page.mouse.move(p1x, p1y);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.company-card', '--glow-x', '--glow-y', p1x, p1y);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);

  // Wait for the 360ms hover translateY(-5px) lift transition to complete while pointer stays stationary
  await page.waitForTimeout(450);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.company-card', '--glow-x', '--glow-y', p1x, p1y);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);

  // Move to a second point inside the card
  const afterHoverBox = await card.boundingBox();
  expect(afterHoverBox).not.toBeNull();
  const p2x = Math.round(afterHoverBox!.x + afterHoverBox!.width * 0.7);
  const p2y = Math.round(afterHoverBox!.y + afterHoverBox!.height * 0.6);
  await page.mouse.move(p2x, p2y);

  const movedMetric = await measureGlowError(page, '.company-card', '--glow-x', '--glow-y', p2x, p2y);
  expect(movedMetric.dx).toBeLessThanOrEqual(1.5);
  expect(movedMetric.dy).toBeLessThanOrEqual(1.5);

  // Scroll smoothly while keeping the pointer stationary on the card
  const beforeScrollTop = movedMetric.rectTop;
  await page.mouse.wheel(0, 120);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.company-card', '--glow-x', '--glow-y', p2x, p2y);
      return { moved: Math.abs(m.rectTop - beforeScrollTop) > 20, maxErr: Math.max(m.dx, m.dy) };
    })
    .toEqual({ moved: true, maxErr: expect.any(Number) });

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.company-card', '--glow-x', '--glow-y', p2x, p2y);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);
});

test('keeps directory panel glow aligned across pointer move and scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/companies');

  const panel = page.locator('.directory-company-panel').first();
  await panel.scrollIntoViewIfNeeded();

  const box = await panel.boundingBox();
  expect(box).not.toBeNull();

  const px = Math.round(box!.x + box!.width * 0.4);
  const py = Math.round(box!.y + box!.height * 0.5);
  await page.mouse.move(px, py);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.directory-company-panel', '--glow-x', '--glow-y', px, py);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);

  await page.mouse.wheel(0, 80);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.directory-company-panel', '--glow-x', '--glow-y', px, py);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);
});

test('keeps Goodman Technologies featured card glow aligned across move and scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/companies/goodman-technologies');

  const card = page.locator('.technologies-service-featured').first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);

  const box = await card.boundingBox();
  expect(box).not.toBeNull();

  const px = Math.round(box!.x + box!.width * 0.5);
  const py = Math.round(box!.y + box!.height * 0.45);
  await page.mouse.move(px, py);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.technologies-service-featured', '--pointer-x', '--pointer-y', px, py);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);

  await page.mouse.wheel(0, 90);

  await expect
    .poll(async () => {
      const m = await measureGlowError(page, '.technologies-service-featured', '--pointer-x', '--pointer-y', px, py);
      return Math.max(m.dx, m.dy);
    })
    .toBeLessThanOrEqual(1.5);
});
