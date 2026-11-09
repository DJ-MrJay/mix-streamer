type ScreenOrientationLike = {
  lock?: (orientation: OrientationLockType) => Promise<unknown> | unknown;
  unlock?: () => boolean | void | Promise<unknown>;
};

type ScreenLike = {
  orientation?: ScreenOrientationLike;
};

export async function lockVideoOrientation(
  screenLike: ScreenLike | null | undefined,
  orientation: OrientationLockType,
): Promise<boolean> {
  const orientationApi = screenLike?.orientation;
  if (!orientationApi || typeof orientationApi.lock !== "function") {
    return false;
  }

  try {
    await orientationApi.lock(orientation);
    return true;
  } catch {
    return false;
  }
}

export async function unlockVideoOrientation(
  screenLike: ScreenLike | null | undefined,
): Promise<boolean> {
  const orientationApi = screenLike?.orientation;
  if (!orientationApi || typeof orientationApi.unlock !== "function") {
    return true;
  }

  try {
    const result = orientationApi.unlock();
    return result === undefined || result === true;
  } catch {
    return false;
  }
}
