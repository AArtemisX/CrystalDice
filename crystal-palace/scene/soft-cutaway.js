import { ShaderChunk } from "three";
import { softenClipping } from "./soft-cutaway-chunk.js";

// Patch once at import, before any palace shader compiles (see soft-cutaway-chunk.js).
softenClipping(ShaderChunk);
