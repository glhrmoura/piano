import { RuntimeLoader } from '@rive-app/canvas-lite';
import riveWasmUrl from '@rive-app/canvas-lite/rive.wasm?url';

RuntimeLoader.setWasmUrl(riveWasmUrl);

export { Alignment, Fit, Layout, Rive, RiveFile } from '@rive-app/canvas-lite';
