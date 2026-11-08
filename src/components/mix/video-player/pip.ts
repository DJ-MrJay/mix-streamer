type WebKitVideoElement = HTMLVideoElement & {
  webkitPresentationMode?: "inline" | "fullscreen" | "picture-in-picture";
  webkitSetPresentationMode?: (
    mode: "inline" | "fullscreen" | "picture-in-picture",
  ) => Promise<unknown> | unknown;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
};

const getWebKitVideo = (video: HTMLVideoElement) =>
  video as WebKitVideoElement;

const supportsWebKitPresentationMode = (video: HTMLVideoElement) => {
  const webkitVideo = getWebKitVideo(video);
  if (typeof webkitVideo.webkitSupportsPresentationMode !== "function") {
    return false;
  }

  try {
    return webkitVideo.webkitSupportsPresentationMode("picture-in-picture");
  } catch {
    return false;
  }
};

export const isPiPAvailable = () => {
  if (typeof document === "undefined") return false;
  if (document.pictureInPictureEnabled === true) return true;
  if (typeof HTMLVideoElement === "undefined") return false;

  return (
    "webkitSetPresentationMode" in HTMLVideoElement.prototype ||
    "webkitSetPresentationMode" in document.createElement("video")
  );
};

export const isPiPSupported = (video: HTMLVideoElement) =>
  document.pictureInPictureEnabled === true ||
  supportsWebKitPresentationMode(video);

export const isVideoInPiP = (video: HTMLVideoElement) =>
  document.pictureInPictureElement === video ||
  getWebKitVideo(video).webkitPresentationMode === "picture-in-picture";

export const enterPiP = async (video: HTMLVideoElement) => {
  if (
    document.pictureInPictureEnabled === true &&
    typeof video.requestPictureInPicture === "function"
  ) {
    await video.requestPictureInPicture();
    return;
  }

  const webkitVideo = getWebKitVideo(video);
  if (typeof webkitVideo.webkitSetPresentationMode === "function") {
    await webkitVideo.webkitSetPresentationMode("picture-in-picture");
    return;
  }

  throw new Error("Picture-in-picture is not supported.");
};

export const exitPiP = async (video: HTMLVideoElement) => {
  if (
    document.pictureInPictureElement === video &&
    typeof document.exitPictureInPicture === "function"
  ) {
    await document.exitPictureInPicture();
    return;
  }

  const webkitVideo = getWebKitVideo(video);
  if (
    typeof webkitVideo.webkitSetPresentationMode === "function" &&
    webkitVideo.webkitPresentationMode !== "inline"
  ) {
    await webkitVideo.webkitSetPresentationMode("inline");
  }
};
