import { test, expect } from "@playwright/test";

import {
  lockVideoOrientation,
  unlockVideoOrientation,
} from "../src/components/mix/video-player/useFullscreen";

test.describe("Homepage and navigation", () => {
  test("homepage loads", async ({ page }) => {
    await page.goto("http://localhost:3000");
  });

  test('click "Browse all audio mixes" navigates to /audiomixes', async ({
    page,
  }) => {
    await page.goto("http://localhost:3000");
    await page.click("text=Browse all audio mixes");
    await page.waitForURL("**/audiomixes");
  });

  test('click "Browse all video mixes" navigates to /videomixes', async ({
    page,
  }) => {
    await page.goto("http://localhost:3000");
    await page.click("text=Browse all video mixes");
    await page.waitForURL("**/videomixes");
  });

  test("hero background respects fixed-attachment rules", async ({
    page,
    browserName,
    viewport,
  }) => {
    await page.goto("http://localhost:3000");

    const heroSection = page.locator(
      "section.relative.min-h-\\[calc\\(100dvh-68px\\)\\]",
    );
    await expect(heroSection).toBeVisible();

    // Determine expected presence of bg-fixed class
    const isWebKit = browserName === "webkit";
    const isMobileViewport = viewport && viewport.width < 768; // Treat small screens as mobile
    const shouldHaveBgFixed = !isWebKit && !isMobileViewport;

    if (shouldHaveBgFixed) {
      await expect(heroSection).toHaveClass(/bg-fixed/);
    } else {
      await expect(heroSection).not.toHaveClass(/bg-fixed/);
    }
  });
  test("video fullscreen orientation helpers lock and unlock Android-friendly orientation state", async () => {
    const fakeScreen = {
      orientation: {
        lock: async (value: string) => value,
        unlock: () => true,
      },
    } as unknown as Screen;

    await expect(lockVideoOrientation(fakeScreen, "landscape")).resolves.toBe(
      true,
    );
    await expect(unlockVideoOrientation(fakeScreen)).resolves.toBe(true);
  });
});
