import * as THREE from "three";
import { useLoader } from "@react-three/fiber";

/** Older Safari and Firefox cannot flip a picture while unpacking it; they take the slower way. */
function unpacksInBackground() {
  if (typeof createImageBitmap === "undefined") return false;
  const ua = navigator.userAgent;
  const safari = /^((?!chrome|android).)*safari/i.test(ua) ? Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0) : null;
  const firefox = ua.match(/Firefox\/(\d+)/)?.[1];
  return !(safari !== null && safari < 17) && !(firefox && Number(firefox) < 98);
}

/** Like TextureLoader, but the picture is unpacked in the background instead of at the moment it goes to the graphics card. */
class PictureLoader extends THREE.Loader<THREE.Texture> {
  load(url: string, onLoad: (t: THREE.Texture) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: unknown) => void) {
    if (!unpacksInBackground()) {
      new THREE.TextureLoader(this.manager).load(url, onLoad, onProgress, onError);
      return;
    }
    const bitmaps = new THREE.ImageBitmapLoader(this.manager);
    bitmaps.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });
    bitmaps.load(
      url,
      (image) => {
        const t = new THREE.Texture(image as unknown as HTMLImageElement);
        t.flipY = false; // already done
        t.needsUpdate = true;
        onLoad(t);
      },
      onProgress,
      onError,
    );
  }
}

/** Textures by address. They are not uploaded here: Warmup does that bit by bit. */
export const usePictures = (urls: string[]): THREE.Texture[] => useLoader(PictureLoader, urls);
usePictures.preload = (urls: string[]) => useLoader.preload(PictureLoader, urls);
