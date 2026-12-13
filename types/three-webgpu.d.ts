// `three` 0.187.0 ships no .d.ts for these two newer subpath builds (only
// the classic `three` entry has upstream types via @types/three). Declaring
// them as `any`-typed modules unblocks the build; the molten/ components
// that use them are otherwise fully typed.
declare module 'three/webgpu';
declare module 'three/tsl';
